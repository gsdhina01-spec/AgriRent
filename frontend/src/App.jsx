import { useEffect, useState } from 'react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const CITIES = ['All', 'Hosur', 'Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Thanjavur', 'Erode', 'Trichy'];

function App() {
  const isAdminPage = window.location.pathname.startsWith('/admin');

  const [equipment, setEquipment] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('agrirent_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authForm, setAuthForm] = useState({ name: '', phone: '', password: '', city: 'Hosur' });

  const [adminPassword, setAdminPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: 'Tractor',
    price_per_day: '',
    location: 'Hosur'
  });

  const fetchEquipment = () => {
    fetch(`${API_URL}/api/equipment`)
      .then((res) => res.json())
      .then((data) => setEquipment(data))
      .catch((err) => console.error('Error fetching equipment:', err));
  };

  useEffect(() => {
    fetchEquipment();
    if (user && user.city) {
      setSelectedCity(user.city);
    }
  }, [user]);

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    const endpoint = isRegisterMode ? '/api/register' : '/api/login';

    fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(authForm)
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Authentication failed');
          return;
        }
        localStorage.setItem('agrirent_user', JSON.stringify(data));
        setUser(data);
        setSelectedCity(data.city);
        setShowAuthModal(false);
        setAuthForm({ name: '', phone: '', password: '', city: 'Hosur' });
      })
      .catch((err) => console.error('Auth error:', err));
  };

  const handleLogout = () => {
    localStorage.removeItem('agrirent_user');
    setUser(null);
    setSelectedCity('All');
  };

  const handleBook = (id) => {
    if (!user) {
      alert('Please login or create an account to book equipment.');
      setShowAuthModal(true);
      return;
    }

    fetch(`${API_URL}/api/equipment/${id}/book`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ booked_by: `${user.name} (${user.phone})` })
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) alert(data.error);
        fetchEquipment();
      })
      .catch((err) => console.error('Error booking equipment:', err));
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPassword.trim()) setIsAuthenticated(true);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    fetch(`${API_URL}/api/equipment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': adminPassword
      },
      body: JSON.stringify(formData)
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Wrong Admin Password!');
          setIsAuthenticated(false);
          return;
        }
        setFormData({ name: '', category: 'Tractor', price_per_day: '', location: 'Hosur' });
        fetchEquipment();
      })
      .catch((err) => console.error('Error adding equipment:', err));
  };

  const handleReset = (id) => {
    fetch(`${API_URL}/api/equipment/${id}/reset`, {
      method: 'PUT',
      headers: { 'x-admin-password': adminPassword }
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Wrong Admin Password!');
          setIsAuthenticated(false);
          return;
        }
        fetchEquipment();
      })
      .catch((err) => console.error('Error resetting status:', err));
  };

  const handleDelete = (id) => {
    if (!window.confirm('Delete this equipment permanently?')) return;
    fetch(`${API_URL}/api/equipment/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-password': adminPassword }
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Wrong Admin Password!');
          setIsAuthenticated(false);
          return;
        }
        fetchEquipment();
      })
      .catch((err) => console.error('Error deleting equipment:', err));
  };

  const filteredEquipment = equipment.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.location.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'All' || item.category === category;
    const matchesCity =
      selectedCity === 'All' || item.location.toLowerCase() === selectedCity.toLowerCase();
    return matchesSearch && matchesCategory && matchesCity;
  });

  if (isAdminPage) {
    if (!isAuthenticated) {
      return (
        <div className="container" style={{ maxWidth: '420px', marginTop: '80px' }}>
          <div className="add-section">
            <h2>AgriRent Owner Portal</h2>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              Enter your admin password to manage equipment listings.
            </p>
            <form onSubmit={handleAdminLogin} className="add-form" style={{ flexDirection: 'column' }}>
              <input
                type="password"
                placeholder="Admin Password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                required
              />
              <button type="submit">Unlock Dashboard</button>
            </form>
          </div>
        </div>
      );
    }

    return (
      <div className="container">
        <header className="header" style={{ background: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>AgriRent — Owner Dashboard</h1>
            <p>Manage inventory, availability & customer bookings</p>
          </div>
          <button onClick={() => { setIsAuthenticated(false); setAdminPassword(''); }} style={{ background: '#dc2626' }}>
            Lock Dashboard
          </button>
        </header>

        <section className="add-section">
          <h2>Add New Equipment</h2>
          <form onSubmit={handleAdd} className="add-form">
            <input
              type="text"
              placeholder="Equipment Name (e.g., John Deere 5050D)"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
              <option value="Tractor">Tractor</option>
              <option value="Harvester">Harvester</option>
              <option value="Tillage">Tillage</option>
              <option value="Sprayer">Sprayer</option>
            </select>
            <input
              type="number"
              placeholder="Price / Day (₹)"
              value={formData.price_per_day}
              onChange={(e) => setFormData({ ...formData, price_per_day: e.target.value })}
              required
            />
            <select value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })}>
              {CITIES.filter((c) => c !== 'All').map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
            <button type="submit">Add Machine</button>
          </form>
        </section>

        <section className="grid">
          {equipment.map((item) => (
            <div key={item.id} className="card">
              <span className="badge">{item.category}</span>
              <h3>{item.name}</h3>
              <p className="location">Location: {item.location}</p>
              <p className="price">₹{item.price_per_day} / day</p>
              <p className={`status ${item.availability === 'Available' ? 'avail' : 'booked'}`}>
                {item.availability}
              </p>
              {item.booked_by && (
                <p style={{ fontSize: '0.85rem', color: '#475569', margin: 0 }}>
                  Booked by: <strong>{item.booked_by}</strong>
                </p>
              )}
              {item.availability === 'Booked' && (
                <button onClick={() => handleReset(item.id)} style={{ background: '#0284c7' }}>
                  Mark Available
                </button>
              )}
              <button onClick={() => handleDelete(item.id)} style={{ background: '#dc2626' }}>
                Delete Listing
              </button>
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="container">
      <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1>AgriRent</h1>
          <p>Farm Equipment Rental Marketplace</p>
        </div>

        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span>
              Welcome, <strong>{user.name}</strong> ({user.city})
            </span>
            <button onClick={handleLogout} style={{ background: 'rgba(255,255,255,0.2)' }}>
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={() => { setIsRegisterMode(false); setShowAuthModal(true); }}
            style={{ background: 'white', color: '#1b5e20' }}
          >
            Farmer Login / Sign Up
          </button>
        )}
      </header>

      {showAuthModal && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100
          }}
        >
          <div className="add-section" style={{ width: '100%', maxWidth: '400px', margin: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ margin: 0 }}>{isRegisterMode ? 'Create Farmer Account' : 'Farmer Login'}</h2>
              <button onClick={() => setShowAuthModal(false)} style={{ background: '#e2e8f0', color: '#1e293b', padding: '4px 10px' }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="add-form" style={{ flexDirection: 'column' }}>
              {isRegisterMode && (
                <input
                  type="text"
                  placeholder="Full Name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  required
                />
              )}
              <input
                type="tel"
                placeholder="Phone Number"
                value={authForm.phone}
                onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                required
              />
              {isRegisterMode && (
                <select
                  value={authForm.city}
                  onChange={(e) => setAuthForm({ ...authForm, city: e.target.value })}
                >
                  {CITIES.filter((c) => c !== 'All').map((city) => (
                    <option key={city} value={city}>Your City: {city}</option>
                  ))}
                </select>
              )}
              <button type="submit">{isRegisterMode ? 'Sign Up & Find Equipment' : 'Login'}</button>
            </form>

            <p style={{ marginTop: '14px', fontSize: '0.9rem', textAlign: 'center' }}>
              {isRegisterMode ? 'Already have an account? ' : "New to AgriRent? "}
              <span
                onClick={() => setIsRegisterMode(!isRegisterMode)}
                style={{ color: '#1b5e20', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' }}
              >
                {isRegisterMode ? 'Login here' : 'Create Account'}
              </span>
            </p>
          </div>
        </div>
      )}

      <section className="filter-bar">
        <select value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)}>
          <option value="All">All Cities</option>
          {CITIES.filter((c) => c !== 'All').map((city) => (
            <option key={city} value={city}>Near: {city}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search machine name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="All">All Categories</option>
          <option value="Tractor">Tractor</option>
          <option value="Harvester">Harvester</option>
          <option value="Tillage">Tillage</option>
          <option value="Sprayer">Sprayer</option>
        </select>
      </section>

      {selectedCity !== 'All' && (
        <p style={{ marginBottom: '16px', color: '#1b5e20', fontWeight: '600' }}>
          Showing equipment near {selectedCity}{' '}
          <span
            onClick={() => setSelectedCity('All')}
            style={{ textDecoration: 'underline', cursor: 'pointer', marginLeft: '8px', color: '#475569' }}
          >
            (Show all cities)
          </span>
        </p>
      )}

      {filteredEquipment.length === 0 ? (
        <div className="add-section" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>
            No equipment listed in <strong>{selectedCity}</strong> yet.
          </p>
          <button onClick={() => setSelectedCity('All')}>View All Available Cities</button>
        </div>
      ) : (
        <section className="grid">
          {filteredEquipment.map((item) => (
            <div key={item.id} className="card">
              <span className="badge">{item.category}</span>
              <h3>{item.name}</h3>
              <p className="location">Location: {item.location}</p>
              <p className="price">₹{item.price_per_day} / day</p>
              <p className={`status ${item.availability === 'Available' ? 'avail' : 'booked'}`}>
                {item.availability}
              </p>

              {item.availability === 'Available' ? (
                <button onClick={() => handleBook(item.id)}>Book Now</button>
              ) : (
                <button disabled style={{ background: '#94a3b8', cursor: 'not-allowed' }}>
                  Currently Booked
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default App;