import { useState, useEffect } from 'react';
import { User, Mail, Phone, MapPin, Plus, Trash2, Save } from 'lucide-react';
import './DashboardTabs.css';

const ProfileTab = ({ customer, onUpdate }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [favoriteLocations, setFavoriteLocations] = useState([]);
  const [newLocation, setNewLocation] = useState({
    country: '',
    city: '',
  });
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSuccessMessage, setPasswordSuccessMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (customer) {
      setFormData({
        firstName: customer.firstName || '',
        lastName: customer.lastName || '',
        phone: customer.phone || '',
      });
    }
    fetchFavoriteLocations();
  }, [customer]);

  const fetchFavoriteLocations = async () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const response = await fetch(`${API_BASE}/api/dashboard/favorite-locations`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setFavoriteLocations(data.data);
      }
    } catch (error) {
      console.error('Fetch favorite locations error:', error);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const response = await fetch(`${API_BASE}/api/dashboard/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        alert('Profile updated successfully!');
        if (onUpdate) onUpdate();
      }
    } catch (error) {
      console.error('Update profile error:', error);
      alert('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccessMessage('');

    // Validation
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setPasswordError('All password fields are required');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      setPasswordError('New password must be different from current password');
      return;
    }

    setChangingPassword(true);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const response = await fetch(`${API_BASE}/api/dashboard/change-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setPasswordSuccessMessage('Password changed successfully!');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        setTimeout(() => setPasswordSuccessMessage(''), 3000);
      } else {
        setPasswordError(data.message || 'Failed to change password');
      }
    } catch (error) {
      console.error('Change password error:', error);
      setPasswordError('Failed to change password. Please try again.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleAddLocation = async (e) => {
    e.preventDefault();

    if (!newLocation.country || !newLocation.city) {
      alert('Please enter both country and city');
      return;
    }

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const response = await fetch(`${API_BASE}/api/dashboard/favorite-locations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newLocation)
      });

      const data = await response.json();

      if (data.success) {
        alert('Location added successfully!');
        setNewLocation({ country: '', city: '' });
        setShowAddLocation(false);
        fetchFavoriteLocations();
      } else {
        alert(data.message || 'Failed to add location');
      }
    } catch (error) {
      console.error('Add location error:', error);
      alert('Failed to add location. Please try again.');
    }
  };

  const handleDeleteLocation = async (locationId) => {
    if (!confirm('Delete this location?')) return;

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const response = await fetch(`${API_BASE}/api/dashboard/favorite-locations/${locationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchFavoriteLocations();
      }
    } catch (error) {
      console.error('Delete location error:', error);
    }
  };

  return (
    <div className="profile-tab">
      <div className="tab-header">
        <h1>Profile & Preferences</h1>
      </div>

      {/* Personal Information */}
      <div className="section">
        <h2>Personal Information</h2>
        <form onSubmit={handleUpdateProfile} className="profile-form">
          <div className="form-row">
            <div className="form-group">
              <label>
                <User size={18} />
                First Name
              </label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>
                <User size={18} />
                Last Name
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>
              <Mail size={18} />
              Email
            </label>
            <input
              type="email"
              value={customer?.email || ''}
              disabled
              className="disabled-input"
            />
            <small>Email cannot be changed</small>
          </div>

          <div className="form-group">
            <label>
              <Phone size={18} />
              Phone Number
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>

          <button type="submit" className="btn-save" disabled={saving}>
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Change Password */}
      <div className="section">
        <h2>Change Password</h2>
        <form onSubmit={handleChangePassword} className="profile-form">
          {passwordError && (
            <div className="error-message" style={{ color: '#dc3545', marginBottom: '1rem' }}>
              {passwordError}
            </div>
          )}
          {passwordSuccessMessage && (
            <div className="success-message" style={{ color: '#28a745', marginBottom: '1rem' }}>
              {passwordSuccessMessage}
            </div>
          )}

          <div className="form-group">
            <label>
              Current Password
            </label>
            <input
              type="password"
              value={passwordData.currentPassword}
              onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
              placeholder="Enter current password"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>
                New Password
              </label>
              <input
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                placeholder="Enter new password (min 6 characters)"
              />
            </div>

            <div className="form-group">
              <label>
                Confirm New Password
              </label>
              <input
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                placeholder="Confirm new password"
              />
            </div>
          </div>

          <button type="submit" className="btn-save" disabled={changingPassword}>
            <Save size={18} />
            {changingPassword ? 'Changing Password...' : 'Change Password'}
          </button>
        </form>
      </div>

      {/* Favorite Locations */}
      <div className="section">
        <div className="section-header">
          <h2>Favorite Locations</h2>
          <button 
            className="btn-add"
            onClick={() => setShowAddLocation(!showAddLocation)}
          >
            <Plus size={18} />
            Add Location
          </button>
        </div>

        {showAddLocation && (
          <form onSubmit={handleAddLocation} className="add-location-form">
            <div className="form-row">
              <div className="form-group">
                <input
                  type="text"
                  placeholder="Country"
                  value={newLocation.country}
                  onChange={(e) => setNewLocation({ ...newLocation, country: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <input
                  type="text"
                  placeholder="City"
                  value={newLocation.city}
                  onChange={(e) => setNewLocation({ ...newLocation, city: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary-small">Add</button>
              <button 
                type="button" 
                className="btn-secondary-small"
                onClick={() => setShowAddLocation(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {favoriteLocations.length === 0 ? (
          <div className="empty-state-small">
            <MapPin size={48} />
            <p>No favorite locations saved</p>
          </div>
        ) : (
          <div className="locations-list">
            {favoriteLocations.map((location) => (
              <div key={location._id} className="location-card">
                <div className="location-icon">
                  <MapPin size={20} />
                </div>
                <div className="location-info">
                  <h4>{location.country}</h4>
                  <p className="location-city">{location.city}</p>
                </div>
                <button 
                  className="btn-delete-icon"
                  onClick={() => handleDeleteLocation(location._id)}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileTab;
