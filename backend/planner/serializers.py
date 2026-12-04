from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Recipe, RecipeIngredient, MealPlanEntry, GroceryListItem


class RegisterSerializer(serializers.ModelSerializer):
        password = serializers.CharField(write_only=True, min_length=6)

        class Meta:
            model = User
            fields = ['id', 'username', 'email', 'password']

        def create(self, validated_data):
            return User.objects.create_user(
                username=validated_data['username'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
            )


class RecipeIngredientSerializer(serializers.ModelSerializer):
        class Meta:
            model = RecipeIngredient
            fields = ['id', 'name', 'quantity', 'unit', 'category']

class RecipeSerializer(serializers.ModelSerializer):
        ingredients = RecipeIngredientSerializer(many=True)

        class Meta:
            model = Recipe
            fields = [
                'id', 'title', 'description', 'servings',
                'prep_time_mins', 'instructions', 'ingredients', 'created_at'
            ]

        def create(self, validated_data):
            ingredients_data = validated_data.pop('ingredients', [])
            recipe = Recipe.objects.create(**validated_data)
            for item in ingredients_data:
                RecipeIngredient.objects.create(recipe=recipe, **item)
            return recipe

        def update(self, instance, validated_data):
            ingredients_data = validated_data.pop('ingredients', None)
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            instance.save()

            if ingredients_data is not None:
                instance.ingredients.all().delete()
                for item in ingredients_data:
                    RecipeIngredient.objects.create(recipe=instance, **item)
            return instance


class MealPlanEntrySerializer(serializers.ModelSerializer):
        recipe_title = serializers.CharField(source='recipe.title', read_only=True)
        recipe_servings = serializers.IntegerField(source='recipe.servings', read_only=True)

        class Meta:
            model = MealPlanEntry
            fields = ['id', 'recipe', 'recipe_title', 'recipe_servings', 'date', 'meal_type', 'servings']


class GroceryListItemSerializer(serializers.ModelSerializer):
        class Meta:
            model = GroceryListItem
            fields = ['id', 'name', 'quantity', 'unit', 'category', 'is_checked', 'is_manual']
