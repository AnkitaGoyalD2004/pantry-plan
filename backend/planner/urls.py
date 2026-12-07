from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
        RegisterView,
        RecipeViewSet,
        MealPlanEntryViewSet,
        GroceryListItemViewSet,
    )

router = DefaultRouter()
router.register('recipes', RecipeViewSet, basename='recipe')
router.register('meal-plans', MealPlanEntryViewSet, basename='meal-plan')
router.register('grocery-list', GroceryListItemViewSet, basename='grocery-list')

urlpatterns = [
        path('auth/register/', RegisterView.as_view(), name='register'),
        path('auth/login/', TokenObtainPairView.as_view(), name='login'),
        path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
        path('', include(router.urls)),
    ]

