import { useEffect, useState } from 'react';
    import { useNavigate } from 'react-router-dom';
    import api from '../api/client';

    const MEAL_TYPES = [
      { value: 'breakfast', label: 'Breakfast' },
      { value: 'lunch', label: 'Lunch' },
      { value: 'dinner', label: 'Dinner' },
      { value: 'snack', label: 'Snack' },
    ];

    const formatDate = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const getWeekDates = (weekOffset = 0) => {
      const now = new Date();
      const day = now.getDay();
      const diffToMon = day === 0 ? -6 : 1 - day;
      const monday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + diffToMon + weekOffset * 7
      );

      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        return {
          iso: formatDate(d),
          label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        };
      });
    };

    export default function MealPlannerPage() {
      const navigate = useNavigate();
      const [weekOffset, setWeekOffset] = useState(0);
      const [entries, setEntries] = useState([]);
      const [recipes, setRecipes] = useState([]);
      const [slotModal, setSlotModal] = useState(null); // { date, meal_type }
      const [selectedRecipeId, setSelectedRecipeId] = useState('');
      const [servings, setServings] = useState(2);
      const [generating, setGenerating] = useState(false);

      const days = getWeekDates(weekOffset);
      const startDate = days[0].iso;
      const endDate = days[6].iso;

      const fetchEntries = async () => {
        const res = await api.get('meal-plans/', {
          params: { start_date: startDate, end_date: endDate },
        });
        setEntries(res.data);
      };

      useEffect(() => {
        api.get('recipes/').then((res) => {
          setRecipes(res.data);
          if (res.data.length > 0) {
            setSelectedRecipeId(String(res.data[0].id));
            setServings(res.data[0].servings);
          }
        });
      }, []);

      useEffect(() => {
        fetchEntries();
      }, [weekOffset]);

      const openAddModal = (date, mealType) => {
        if (recipes.length > 0 && !selectedRecipeId) {
          setSelectedRecipeId(String(recipes[0].id));
          setServings(recipes[0].servings);
        }
        setSlotModal({ date, meal_type: mealType });
      };
    
      const handleRecipeChange = (id) => {
        setSelectedRecipeId(id);
        const found = recipes.find((r) => String(r.id) === id);
        if (found) setServings(found.servings);
      };

      const handleAddMeal = async (e) => {
        e.preventDefault();
        if (!selectedRecipeId || !slotModal) return;

        await api.post('meal-plans/', {
          recipe: Number(selectedRecipeId),
          date: slotModal.date,
          meal_type: slotModal.meal_type,
          servings: Number(servings) || 1,
        });
        setSlotModal(null);
        fetchEntries();
      };

      const handleRemoveMeal = async (id) => {
        await api.delete(`meal-plans/${id}/`);
        fetchEntries();
      };

      const handleGenerateGroceryList = async () => {
        setGenerating(true);
        try {
          await api.post('grocery-list/generate/', {
            start_date: startDate,
            end_date: endDate,
          });
          navigate('/grocery');
        } finally {
          setGenerating(false);
        }
      };

      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Weekly Meal Planner</h1>
              <p className="text-sm text-gray-500">
                {days[0].label} — {days[6].label}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setWeekOffset((w) => w - 1)}
                className="border bg-white hover:bg-gray-100 px-3 py-2 rounded-lg text-sm cursor-pointer"
              >
                ← Prev
              </button>
              <button
                onClick={() => setWeekOffset(0)}
                className="border bg-white hover:bg-gray-100 px-3 py-2 rounded-lg text-sm cursor-pointer"
              >
                This Week
              </button>
              <button
                onClick={() => setWeekOffset((w) => w + 1)}
                className="border bg-white hover:bg-gray-100 px-3 py-2 rounded-lg text-sm cursor-pointer"
              >
                Next →
              </button>
              <button
                onClick={handleGenerateGroceryList}
                disabled={generating}
                className="ml-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2 rounded-lg
                text-sm cursor-pointer disabled:opacity-50"
              >
                {generating ? 'Generating...' : '🛒 Generate Grocery List'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {days.map((day) => (
              <div key={day.iso} className="bg-white rounded-xl border shadow-sm p-4">
                <h2 className="font-semibold text-gray-800 mb-3">{day.label}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {MEAL_TYPES.map((meal) => {
                    const slotEntries = entries.filter(
                      (entry) => entry.date === day.iso && entry.meal_type === meal.value
                    );

                    return (
                      <div key={meal.value} className="bg-gray-50 rounded-lg p-3 flex flex-col justify-between
                      min-h-24">
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                              {meal.label}
                            </span>
                            <button
                              onClick={() => openAddModal(day.iso, meal.value)}
                              className="text-xs text-emerald-600 font-medium hover:underline cursor-pointer"
                            >
                              + Add
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {slotEntries.map((entry) => (
                              <div
                                key={entry.id}
                                className="bg-white border rounded-md px-2.5 py-1.5 flex items-center
                                justify-between gap-2 text-sm"
                              >
                                <div className="truncate">
                                  <span className="font-medium text-gray-800">{entry.recipe_title}</span>
                                  <span className="text-xs text-gray-500 ml-1.5">({entry.servings} serv)</span>
                                </div>
                                <button
                                  onClick={() => handleRemoveMeal(entry.id)}
                                  className="text-gray-400 hover:text-red-500 text-xs cursor-pointer"
                                  title="Remove"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {slotModal && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-gray-800 capitalize">
                    Add {slotModal.meal_type} ({slotModal.date})
                  </h3>
                  <button
                    onClick={() => setSlotModal(null)}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {recipes.length === 0 ? (
                  <p className="text-sm text-gray-600">
                    You haven&apos;t added any recipes yet! Go to the <strong>Recipes</strong> page first.
                  </p>
                ) : (
                  <form onSubmit={handleAddMeal} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Recipe</label>
                      <select
                        value={selectedRecipeId}
                        onChange={(e) => handleRecipeChange(e.target.value)}
                        className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
                      >
                        {recipes.map((r) => (
                          <option key={r.id} value={r.id}>{r.title}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Servings</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={servings}
                        onChange={(e) => setServings(e.target.value)}
                        className="w-full border rounded-lg px-3 py-2 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2
                      rounded-lg text-sm cursor-pointer"
                    >
                      Save to Plan
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }
