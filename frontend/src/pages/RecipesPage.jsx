import { useEffect, useState } from 'react';
    import api from '../api/client';

    const CATEGORIES = [
      { value: 'produce', label: 'Produce' },
      { value: 'dairy', label: 'Dairy' },
      { value: 'meat', label: 'Meat & Seafood' },
      { value: 'pantry', label: 'Pantry' },
      { value: 'spices', label: 'Spices' },
      { value: 'bakery', label: 'Bakery' },
      { value: 'other', label: 'Other' },
    ];

    const emptyIngredient = () => ({ name: '', quantity: 1, unit: 'pcs', category: 'other' });

    const emptyForm = () => ({
      title: '',
      description: '',
      servings: 2,
      prep_time_mins: 20,
      instructions: '',
      ingredients: [emptyIngredient()],
    });

    export default function RecipesPage() {
      const [recipes, setRecipes] = useState([]);
      const [search, setSearch] = useState('');
      const [showForm, setShowForm] = useState(false);
      const [editingId, setEditingId] = useState(null);
      const [form, setForm] = useState(emptyForm());
      const [selectedRecipe, setSelectedRecipe] = useState(null);
      const [error, setError] = useState('');

      const fetchRecipes = async (query = '') => {
        try {
          const res = await api.get('recipes/', { params: query ? { search: query } : {} });
          setRecipes(res.data);
        } catch {
          setError('Failed to load recipes.');
        }
      };

      useEffect(() => {
        fetchRecipes(search);
      }, [search]);

      const openNewForm = () => {
        setEditingId(null);
        setForm(emptyForm());
        setError('');
        setShowForm(true);
      };

      const openEditForm = (recipe) => {
        setEditingId(recipe.id);
        setForm({
          title: recipe.title,
          description: recipe.description || '',
          servings: recipe.servings,
          prep_time_mins: recipe.prep_time_mins,
          instructions: recipe.instructions,
          ingredients: recipe.ingredients.length
            ? recipe.ingredients.map(({ name, quantity, unit, category }) => ({
                name,
                quantity,
                unit,
                category,
              }))
            : [emptyIngredient()],
        });
        setError('');
        setShowForm(true);
      };

      const updateIngredient = (index, field, value) => {
        const updated = [...form.ingredients];
        updated[index] = { ...updated[index], [field]: value };
        setForm({ ...form, ingredients: updated });
      };

      const addIngredientRow = () => {
        setForm({ ...form, ingredients: [...form.ingredients, emptyIngredient()] });
      };

      const removeIngredientRow = (index) => {
        if (form.ingredients.length === 1) return;
        setForm({ ...form, ingredients: form.ingredients.filter((_, i) => i !== index) });
      };

      const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const payload = {
          ...form,
          servings: Number(form.servings),
          prep_time_mins: Number(form.prep_time_mins),
          ingredients: form.ingredients
            .filter((ing) => ing.name.trim() !== '')
            .map((ing) => ({ ...ing, quantity: Number(ing.quantity) || 1 })),
        };

        try {
          if (editingId) {
            await api.put(`recipes/${editingId}/`, payload);
          } else {
            await api.post('recipes/', payload);
          }
          setShowForm(false);
          fetchRecipes(search);
        } catch {
          setError('Could not save recipe. Please check all required fields.');
        }
      };

      const handleDelete = async (id) => {
        if (!window.confirm('Delete this recipe?')) return;
        await api.delete(`recipes/${id}/`);
        if (selectedRecipe?.id === id) setSelectedRecipe(null);
        fetchRecipes(search);
      };

      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-gray-800">My Recipes</h1>
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Search recipes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border bg-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2
                focus:ring-emerald-500"
              />
              <button
                onClick={openNewForm}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2
                rounded-lg cursor-pointer"
              >
                + Add Recipe
              </button>
            </div>
          </div>

          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

          {showForm && (
            <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-gray-800">
                  {editingId ? 'Edit Recipe' : 'New Recipe'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-sm text-gray-500 hover:text-gray-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    placeholder="e.g., Garlic Butter Pasta"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Servings</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={form.servings}
                      onChange={(e) => setForm({ ...form, servings: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Prep (min)</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={form.prep_time_mins}
                      onChange={(e) => setForm({ ...form, prep_time_mins: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  placeholder="Quick 20-minute weeknight dinner"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">Ingredients</label>
                  <button
                    type="button"
                    onClick={addIngredientRow}
                    className="text-sm text-emerald-600 font-medium hover:underline cursor-pointer"
                  >
                    + Add Ingredient
                  </button>
                </div>
                <div className="space-y-2">
                  {form.ingredients.map((ing, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        required
                        placeholder="Ingredient (e.g., Pasta)"
                        value={ing.name}
                        onChange={(e) => updateIngredient(idx, 'name', e.target.value)}
                        className="col-span-5 border rounded-lg px-2.5 py-1.5 text-sm"
                      />
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        required
                        value={ing.quantity}
                        onChange={(e) => updateIngredient(idx, 'quantity', e.target.value)}
                        className="col-span-2 border rounded-lg px-2.5 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="unit (g, cups)"
                        value={ing.unit}
                        onChange={(e) => updateIngredient(idx, 'unit', e.target.value)}
                        className="col-span-2 border rounded-lg px-2.5 py-1.5 text-sm"
                      />
                      <select
                        value={ing.category}
                        onChange={(e) => updateIngredient(idx, 'category', e.target.value)}
                        className="col-span-2 border rounded-lg px-2 py-1.5 text-sm bg-white"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeIngredientRow(idx)}
                        className="col-span-1 text-red-500 hover:text-red-700 text-sm cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
    
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Instructions</label>
                <textarea
                  rows="3"
                  required
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  placeholder="1. Boil pasta... 2. Saute garlic..."
                />
              </div>
    
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-5 py-2
                rounded-lg cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Create Recipe'}
              </button>
            </form>
          )}
    
          {recipes.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center text-gray-500">
              No recipes yet. Click <strong>+ Add Recipe</strong> to create your first one!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recipes.map((recipe) => (
                <div key={recipe.id} className="bg-white rounded-xl shadow-sm border p-5 flex flex-col
                justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">{recipe.title}</h3>
                    {recipe.description && (
                      <p className="text-sm text-gray-500 mt-1">{recipe.description}</p>
                    )}
                    <div className="flex gap-3 text-xs text-gray-500 mt-3">
                      <span>🍽 {recipe.servings} servings</span>
                      <span>⏱ {recipe.prep_time_mins} mins</span>
                      <span>🥕 {recipe.ingredients.length} ingredients</span>
                    </div>
                  </div>
    
                  <div className="flex gap-2 mt-4 pt-3 border-t text-sm">
                    <button
                      onClick={() => setSelectedRecipe(recipe)}
                      className="text-emerald-600 hover:underline cursor-pointer"
                    >
                      View
                    </button>
                    <button
                      onClick={() => openEditForm(recipe)}
                      className="text-blue-600 hover:underline cursor-pointer ml-2"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(recipe.id)}
                      className="text-red-600 hover:underline cursor-pointer ml-auto"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
    
          {selectedRecipe && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">{selectedRecipe.title}</h2>
                    <p className="text-xs text-gray-500 mt-1">
                      {selectedRecipe.servings} servings · {selectedRecipe.prep_time_mins} mins
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedRecipe(null)}
                    className="text-gray-400 hover:text-gray-600 text-lg cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-gray-700 mb-1">Ingredients</h3>
                  <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                    {selectedRecipe.ingredients.map((ing) => (
                      <li key={ing.id}>
                        {ing.quantity} {ing.unit} {ing.name}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-gray-700 mb-1">Instructions</h3>
                  <p className="text-sm text-gray-600 whitespace-pre-line">{selectedRecipe.instructions}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }
