from django.db import models
from django.contrib.auth.models import User


CATEGORY_CHOICES = [
        ('produce', 'Produce'),
        ('dairy', 'Dairy'),
        ('meat', 'Meat & Seafood'),
        ('pantry', 'Pantry'),
        ('spices', 'Spices'),
        ('bakery', 'Bakery'),
        ('other', 'Other'),
    ]


class Recipe(models.Model):
        user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='recipes')
        title = models.CharField(max_length=200)
        description = models.TextField(blank=True)
        servings = models.PositiveIntegerField(default=2)
        prep_time_mins = models.PositiveIntegerField(default=20)
        instructions = models.TextField()
        created_at = models.DateTimeField(auto_now_add=True)

        class Meta:
            ordering = ['-created_at']

        def __str__(self):
            return self.title


class RecipeIngredient(models.Model):
        recipe = models.ForeignKey(Recipe, on_delete=models.CASCADE, related_name='ingredients')
        name = models.CharField(max_length=120)
        quantity = models.FloatField()
        unit = models.CharField(max_length=40, default='pcs')
        category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='other')

        def __str__(self):
            return f"{self.quantity} {self.unit} {self.name}"


class MealPlanEntry(models.Model):
        MEAL_TYPES = [
            ('breakfast', 'Breakfast'),
            ('lunch', 'Lunch'),
            ('dinner', 'Dinner'),
            ('snack', 'Snack'),
        ]

        user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='meal_plans')
        recipe = models.ForeignKey(Recipe, on_delete=models.CASCADE, related_name='meal_plans')
        date = models.DateField()
        meal_type = models.CharField(max_length=20, choices=MEAL_TYPES)
        servings = models.PositiveIntegerField(default=2)

        class Meta:
            ordering = ['date', 'meal_type']

        def __str__(self):
            return f"{self.date} - {self.meal_type}: {self.recipe.title}"


class GroceryListItem(models.Model):
        user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='grocery_items')
        name = models.CharField(max_length=120)
        quantity = models.FloatField(default=1)
        unit = models.CharField(max_length=40, blank=True, default='')
        category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='other')
        is_checked = models.BooleanField(default=False)
        is_manual = models.BooleanField(default=False)
        created_at = models.DateTimeField(auto_now_add=True)

        class Meta:
            ordering = ['is_checked', 'category', 'name']

        def __str__(self):
            return f"{self.name} ({self.quantity} {self.unit})"
