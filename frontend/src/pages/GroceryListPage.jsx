 import { useEffect, useState } from 'react';
    import api from '../api/client';

    const CATEGORY_LABELS = {
      produce: 'Produce',
      dairy: 'Dairy',
      meat: 'Meat & Seafood',
      pantry: 'Pantry',
      spices: 'Spices',
      bakery: 'Bakery',
      other: 'Other',
    };

    export default function GroceryListPage() {
      const [items, setItems] = useState([]);
      const [name, setName] = useState('');
      const [quantity, setQuantity] = useState(1);
      const [unit, setUnit] = useState('pcs');
      const [category, setCategory] = useState('other');

      const fetchItems = async () => {
        const res = await api.get('grocery-list/');
        setItems(res.data);
      };

      useEffect(() => {
        fetchItems();
      }, []);

      const handleToggle = async (item) => {
        const res = await api.patch(`grocery-list/${item.id}/`, {
          is_checked: !item.is_checked,
        });
        setItems((prev) => prev.map((i) => (i.id === item.id ? res.data : i)));
      };

      const handleDelete = async (id) => {
        await api.delete(`grocery-list/${id}/`);
        setItems((prev) => prev.filter((i) => i.id !== id));
      };

      const handleClearChecked = async () => {
        await api.delete('grocery-list/clear_checked/');
        setItems((prev) => prev.filter((i) => !i.is_checked));
      };

      const handleAddManual = async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const res = await api.post('grocery-list/', {
          name: name.trim(),
          quantity: Number(quantity) || 1,
          unit: unit.trim(),
          category,
        });
        setItems((prev) => [...prev, res.data]);
        setName('');
        setQuantity(1);
        setUnit('pcs');
      };

      const grouped = items.reduce((acc, item) => {
        const key = item.category || 'other';
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
      }, {});

      const checkedCount = items.filter((i) => i.is_checked).length;

      return (
        <div className="space-y-6 max-w-3xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Grocery List</h1>
              <p className="text-sm text-gray-500">
                {checkedCount} of {items.length} items checked
              </p>
            </div>

            {checkedCount > 0 && (
              <button
                onClick={handleClearChecked}
                className="text-sm text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-2
                rounded-lg cursor-pointer"
              >
                Clear Checked ({checkedCount})
              </button>
            )}
          </div>

          {/* Add Manual Item Form */}
          <form onSubmit={handleAddManual} className="bg-white rounded-xl border shadow-sm p-4">
            <p className="text-sm font-medium text-gray-700 mb-2">Add Extra Item</p>
            <div className="grid grid-cols-12 gap-2">
              <input
                type="text"
                required
                placeholder="e.g., Paper Towels"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="col-span-12 sm:col-span-5 border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="col-span-4 sm:col-span-2 border rounded-lg px-2.5 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="col-span-4 sm:col-span-2 border rounded-lg px-2.5 py-2 text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="col-span-4 sm:col-span-2 border rounded-lg px-2 py-2 text-sm bg-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
              <button
                type="submit"
                className="col-span-12 sm:col-span-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg
                py-2 text-sm font-medium cursor-pointer"
              >
                +
              </button>
            </div>
          </form>

          {/* Grouped Grocery Items */}
          {items.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center text-gray-500">
              Your grocery list is empty. Plan some meals on the <strong>Meal Planner</strong> page and click
              <strong>Generate Grocery List</strong>!
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => {
                const catItems = grouped[catKey];
                if (!catItems || catItems.length === 0) return null;

                return (
                  <div key={catKey} className="bg-white rounded-xl border shadow-sm overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2.5 border-b font-semibold text-sm text-gray-700">
                      {catLabel}
                    </div>
                    <ul className="divide-y">
                      {catItems.map((item) => (
                        <li
                          key={item.id}
                          className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-gray-50"
                        >
                          <label className="flex items-center gap-3 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={item.is_checked}
                              onChange={() => handleToggle(item)}
                              className="w-4 h-4 accent-emerald-600 cursor-pointer"
                            />
                            <span
                              className={`text-sm ${
                                item.is_checked ? 'line-through text-gray-400' : 'text-gray-800'
                              }`}
                            >
                              <strong className="font-medium">
                                {item.quantity} {item.unit}
                              </strong>{' '}
                              {item.name}
                            </span>
                            {item.is_manual && (
                              <span className="text-[11px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                                manual
                              </span>
                            )}
                          </label>

                          <button
                            onClick={() => handleDelete(item.id)}
                            className="text-gray-400 hover:text-red-500 text-sm cursor-pointer"
                            title="Remove item"
                          >
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }
