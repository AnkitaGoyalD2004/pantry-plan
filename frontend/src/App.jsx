import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import RecipesPage from './pages/RecipesPage';
import MealPlannerPage from './pages/MealPlannerPage';
import GroceryListPage from './pages/GroceryListPage';


export default function App() {
      const [isAuth, setIsAuth] = useState(Boolean(localStorage.getItem('access_token')));

      const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setIsAuth(false);
      };

      if (!isAuth) {
        return <AuthPage onAuthSuccess={() => setIsAuth(true)} />;
      }

      const linkClass = ({ isActive }) =>
        `px-3 py-2 rounded-lg text-sm font-medium transition ${
          isActive ? 'bg-emerald-100 text-emerald-800' : 'text-gray-600 hover:bg-gray-100'
        }`;

      return (
        <BrowserRouter>
          <div className="min-h-screen bg-gray-50">
            <nav className="bg-white border-b">
              <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
                <span className="text-xl font-bold text-emerald-700">PantryPlan</span>
                <div className="flex items-center gap-2">
                  <NavLink to="/" end className={linkClass}>Recipes</NavLink>
                  <NavLink to="/planner" className={linkClass}>Meal Planner</NavLink>
                  <NavLink to="/grocery" className={linkClass}>Grocery List</NavLink>
                  <button
                    onClick={handleLogout}
                    className="ml-4 text-sm text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg cursor-pointer"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </nav>

            <main className="max-w-6xl mx-auto p-6">
              <Routes>
                <Route path="/" element={<RecipesPage />} />
                    <Route path="/planner" element={<MealPlannerPage />} />
               <Route path="/grocery" element={<GroceryListPage />} />

                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      );
    }
