from django.shortcuts import render

# Create your views here.
from datetime import date, timedelta
from rest_framework import viewsets, generics, permissions, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import Recipe, MealPlanEntry, GroceryListItem
from .serializers import (
        RegisterSerializer,
        RecipeSerializer,
        MealPlanEntrySerializer,
        GroceryListItemSerializer,
    )


class RegisterView(generics.CreateAPIView):
        permission_classes = [permissions.AllowAny]
        serializer_class = RegisterSerializer


class RecipeViewSet(viewsets.ModelViewSet):
        serializer_class = RecipeSerializer

        def get_queryset(self):
            queryset = Recipe.objects.filter(user=self.request.user)
            search = self.request.query_params.get('search')
            if search:
                queryset = queryset.filter(title__icontains=search)
            return queryset

        def perform_create(self, serializer):
            serializer.save(user=self.request.user)


class MealPlanEntryViewSet(viewsets.ModelViewSet):
        serializer_class = MealPlanEntrySerializer

        def get_queryset(self):
            queryset = MealPlanEntry.objects.filter(user=self.request.user).select_related('recipe')
            start_date = self.request.query_params.get('start_date')
            end_date = self.request.query_params.get('end_date')
            if start_date:
                queryset = queryset.filter(date__gte=start_date)
            if end_date:
                queryset = queryset.filter(date__lte=end_date)
            return queryset

        def perform_create(self, serializer):
            if serializer.validated_data['recipe'].user != self.request.user:
                raise PermissionDenied("You can only plan your own recipes.")
            serializer.save(user=self.request.user)


class GroceryListItemViewSet(viewsets.ModelViewSet):
        serializer_class = GroceryListItemSerializer

        def get_queryset(self):
            return GroceryListItem.objects.filter(user=self.request.user)

        def perform_create(self, serializer):
            serializer.save(user=self.request.user, is_manual=True)

        @action(detail=False, methods=['post'])
        def generate(self, request):
            start_str = request.data.get('start_date')
            end_str = request.data.get('end_date')

            try:
                start_date = date.fromisoformat(start_str) if start_str else date.today()
                end_date = date.fromisoformat(end_str) if end_str else start_date + timedelta(days=6)
            except ValueError:
                return Response(
                    {'detail': 'Invalid date format. Use YYYY-MM-DD.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            entries = (
                MealPlanEntry.objects.filter(
                    user=request.user,
                    date__gte=start_date,
                    date__lte=end_date,
                )
                .select_related('recipe')
                .prefetch_related('recipe__ingredients')
            )

            # Combine identical (ingredient name + unit) across all planned meals
            combined = {}
            for entry in entries:
                scale = entry.servings / max(entry.recipe.servings, 1)
                for ing in entry.recipe.ingredients.all():
                    key = (ing.name.strip().lower(), ing.unit.strip().lower())
                    scaled_qty = ing.quantity * scale
                    if key in combined:
                        combined[key]['quantity'] += scaled_qty
                    else:
                        combined[key] = {
                            'name': ing.name.strip(),
                            'quantity': scaled_qty,
                            'unit': ing.unit.strip(),
                            'category': ing.category,
                        }
    
            # Replace previous auto-generated items (keep manually added items)
            GroceryListItem.objects.filter(user=request.user, is_manual=False).delete()

            new_items = [
                GroceryListItem(
                    user=request.user,
                    name=item['name'],
                    quantity=round(item['quantity'], 2),
                    unit=item['unit'],
                    category=item['category'],
                    is_manual=False,
                )
                for item in combined.values()
            ]
            GroceryListItem.objects.bulk_create(new_items)

            all_items = self.get_queryset()
            serializer = self.get_serializer(all_items, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)

        @action(detail=False, methods=['delete'])
        def clear_checked(self, request):
            GroceryListItem.objects.filter(user=request.user, is_checked=True).delete()
            return Response({'detail': 'Checked items removed.'}, status=status.HTTP_200_OK)
