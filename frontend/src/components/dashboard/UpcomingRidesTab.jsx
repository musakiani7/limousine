import { useState, useEffect } from 'react';
import { Calendar, MapPin, Car, Phone, User, Edit, X, Plus, Save } from 'lucide-react';
import './DashboardTabs.css';

const UpcomingRidesTab = () => {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRide, setSelectedRide] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRide, setEditingRide] = useState(null);
  const [formData, setFormData] = useState({
    rideType: 'hourly',
    pickupLocation: { address: '', lat: 0, lng: 0 },
    dropoffLocation: { address: '', lat: 0, lng: 0 },
    pickupDate: '',
    pickupTime: '',
    duration: 4,
    vehicleClass: {
      name: 'Business Sedan',
      vehicle: 'Mercedes S-Class',
      basePrice: 100
    },
    passengerInfo: {
      firstName: '',
      lastName: '',
      email: '',
      phone: ''
    }
  });

  useEffect(() => {
    fetchUpcomingRides();
    
    // Auto-refresh every 30 seconds to get latest status updates
    const refreshInterval = setInterval(() => {
      fetchUpcomingRides();
    }, 30000);
    
    return () => clearInterval(refreshInterval);
  }, []);

  const fetchUpcomingRides = async () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const response = await fetch(`${API_BASE}/api/dashboard/upcoming-rides`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setRides(data.data);
      }
    } catch (error) {
      console.error('Fetch upcoming rides error:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      rideType: 'hourly',
      pickupLocation: { address: '', lat: 0, lng: 0 },
      dropoffLocation: { address: '', lat: 0, lng: 0 },
      pickupDate: '',
      pickupTime: '',
      duration: 4,
      vehicleClass: {
        name: 'Business Sedan',
        vehicle: 'Mercedes S-Class',
        basePrice: 100
      },
      passengerInfo: {
        firstName: '',
        lastName: '',
        email: '',
        phone: ''
      }
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleCreateRide = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const bookingData = {
        ...formData,
        basePrice: formData.vehicleClass.basePrice * (formData.rideType === 'hourly' ? formData.duration : 1),
        totalPrice: formData.vehicleClass.basePrice * (formData.rideType === 'hourly' ? formData.duration : 1),
        estimatedDistance: 0,
        estimatedArrivalTime: formData.pickupTime,
        taxes: 0,
        fees: 0,
        discount: 0,
        currency: 'USD'
      };

      const response = await fetch(`${API_BASE}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bookingData)
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Ride request created successfully!');
        setShowCreateModal(false);
        resetForm();
        fetchUpcomingRides();
      } else {
        alert(`Failed to create ride: ${data.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Create ride error:', error);
      alert('Failed to create ride request. Please try again.');
    }
  };

  const handleEditRide = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const updateData = {
        pickupLocation: formData.pickupLocation,
        dropoffLocation: formData.dropoffLocation,
        pickupDate: formData.pickupDate,
        pickupTime: formData.pickupTime,
        passengerInfo: formData.passengerInfo
      };

      const response = await fetch(`${API_BASE}/api/bookings/${editingRide._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Ride updated successfully!');
        setShowEditModal(false);
        setEditingRide(null);
        resetForm();
        fetchUpcomingRides();
      } else {
        alert(`Failed to update ride: ${data.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Edit ride error:', error);
      alert('Failed to update ride. Please try again.');
    }
  };

  const openEditModal = (ride) => {
    setEditingRide(ride);
    setFormData({
      rideType: ride.rideType,
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation || { address: '', lat: 0, lng: 0 },
      pickupDate: ride.pickupDate.split('T')[0],
      pickupTime: ride.pickupTime,
      duration: ride.duration || 4,
      vehicleClass: ride.vehicleClass,
      passengerInfo: ride.passengerInfo
    });
    setShowEditModal(true);
  };

  const handleCancelRide = async (rideId) => {
    if (!confirm('Are you sure you want to cancel this ride? A refund request will be automatically created.')) return;

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    try {
      const response = await fetch(`${API_BASE}/api/bookings/${rideId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          cancellationReason: 'Customer requested cancellation'
        })
      });

      const data = await response.json();

      if (response.ok) {
        alert('Booking cancelled successfully! A refund request has been created. You can track it in the Refunds section.');
        fetchUpcomingRides();
        setSelectedRide(null);
      } else {
        alert(data.message || 'Failed to cancel booking');
      }
    } catch (error) {
      console.error('Cancel ride error:', error);
      alert('Failed to cancel booking');
    }
  };

  if (loading) {
    return <div className="tab-loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="upcoming-rides-tab">
      <div className="tab-header">
        <div>
          <h1>Upcoming Rides</h1>
          <p>{rides.length} scheduled ride{rides.length !== 1 ? 's' : ''}</p>
        </div>
        <button 
          className="btn-create-ride"
          onClick={() => {
            resetForm();
            setShowCreateModal(true);
          }}
        >
          <Plus size={20} />
          Create Ride Request
        </button>
      </div>

      {rides.length === 0 ? (
        <div className="empty-state">
          <Calendar size={64} />
          <h3>No Upcoming Rides</h3>
          <p>You don't have any scheduled rides at the moment.</p>
        </div>
      ) : (
        <div className="rides-grid">
          {rides.map((ride) => (
            <div key={ride._id} className="upcoming-ride-card">
              <div className="ride-card-header">
                <div>
                  <h3>{ride.bookingReference}</h3>
                  <span className={`status-badge status-${ride.status}`}>
                    {ride.status}
                  </span>
                </div>
                <div className="ride-date-time">
                  <Calendar size={18} />
                  <div>
                    <p>{new Date(ride.pickupDate).toLocaleDateString('en-US', { 
                      weekday: 'short', 
                      month: 'short', 
                      day: 'numeric' 
                    })}</p>
                    <p className="time">{ride.pickupTime}</p>
                  </div>
                </div>
              </div>

              <div className="ride-card-body">
                <div className="location-info">
                  <div className="location-item">
                    <MapPin size={18} className="icon-pickup" />
                    <div>
                      <p className="label">Pickup</p>
                      <p className="value">{ride.pickupLocation.address}</p>
                    </div>
                  </div>

                  {ride.dropoffLocation && (
                    <div className="location-item">
                      <MapPin size={18} className="icon-dropoff" />
                      <div>
                        <p className="label">Drop-off</p>
                        <p className="value">{ride.dropoffLocation.address}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="vehicle-info">
                  <Car size={18} />
                  <div>
                    <p className="vehicle-class">{ride.vehicleClass.name}</p>
                    <p className="vehicle-model">{ride.vehicleClass.vehicle}</p>
                  </div>
                </div>

                {ride.chauffeur && (
                  <div className="chauffeur-info">
                    <User size={18} />
                    <div>
                      <p className="chauffeur-name">
                        {ride.chauffeur.firstName} {ride.chauffeur.lastName}
                      </p>
                      <p className="chauffeur-phone">
                        <Phone size={14} />
                        {ride.chauffeur.phone}
                      </p>
                    </div>
                  </div>
                )}

                <div className="ride-price-section">
                  <span className="price-label">Total</span>
                  <span className="price-value">${ride.totalPrice.toFixed(2)}</span>
                </div>
              </div>

              <div className="ride-card-footer">
                <button 
                  className="btn-view-details"
                  onClick={() => setSelectedRide(ride)}
                >
                  View Details
                </button>
                {(ride.status === 'confirmed' || ride.status === 'pending') && (
                  <>
                    <button 
                      className="btn-edit"
                      onClick={() => openEditModal(ride)}
                    >
                      <Edit size={16} />
                      Edit
                    </button>
                    <button 
                      className="btn-cancel"
                      onClick={() => handleCancelRide(ride._id)}
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ride Details Modal */}
      {selectedRide && (
        <div className="modal-overlay" onClick={() => setSelectedRide(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Ride Details</h2>
              <button className="modal-close" onClick={() => setSelectedRide(null)}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <span className="detail-label">Booking Reference</span>
                <span className="detail-value">{selectedRide.bookingReference}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status</span>
                <span className={`status-badge status-${selectedRide.status}`}>
                  {selectedRide.status}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Pickup Date & Time</span>
                <span className="detail-value">
                  {new Date(selectedRide.pickupDate).toLocaleDateString()} at {selectedRide.pickupTime}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Pickup Location</span>
                <span className="detail-value">{selectedRide.pickupLocation.address}</span>
              </div>
              {selectedRide.dropoffLocation && (
                <div className="detail-row">
                  <span className="detail-label">Drop-off Location</span>
                  <span className="detail-value">{selectedRide.dropoffLocation.address}</span>
                </div>
              )}
              <div className="detail-row">
                <span className="detail-label">Vehicle</span>
                <span className="detail-value">
                  {selectedRide.vehicleClass.name} - {selectedRide.vehicleClass.vehicle}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Passenger</span>
                <span className="detail-value">
                  {selectedRide.passengerInfo.firstName} {selectedRide.passengerInfo.lastName}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Total Price</span>
                <span className="detail-value price">${selectedRide.totalPrice.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Ride Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Ride Request</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleCreateRide}>
              <div className="modal-body">
                <div className="form-section">
                  <h3>Ride Details</h3>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Ride Type</label>
                      <select
                        name="rideType"
                        value={formData.rideType}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="hourly">Hourly Booking</option>
                        <option value="city-to-city">City to City</option>
                        <option value="airport-transfer">Airport Transfer</option>
                      </select>
                    </div>
                    {formData.rideType === 'hourly' && (
                      <div className="form-group">
                        <label>Duration (hours)</label>
                        <input
                          type="number"
                          name="duration"
                          value={formData.duration}
                          onChange={handleInputChange}
                          min="1"
                          max="24"
                          required
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="form-section">
                  <h3>Location Details</h3>
                  <div className="form-group">
                    <label>
                      <MapPin size={16} />
                      Pickup Location
                    </label>
                    <input
                      type="text"
                      name="pickupLocation.address"
                      value={formData.pickupLocation.address}
                      onChange={handleInputChange}
                      placeholder="Enter pickup address"
                      required
                    />
                  </div>
                  {formData.rideType !== 'hourly' && (
                    <div className="form-group">
                      <label>
                        <MapPin size={16} />
                        Drop-off Location
                      </label>
                      <input
                        type="text"
                        name="dropoffLocation.address"
                        value={formData.dropoffLocation.address}
                        onChange={handleInputChange}
                        placeholder="Enter drop-off address"
                        required={formData.rideType !== 'hourly'}
                      />
                    </div>
                  )}
                </div>

                <div className="form-section">
                  <h3>Date & Time</h3>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Pickup Date</label>
                      <input
                        type="date"
                        name="pickupDate"
                        value={formData.pickupDate}
                        onChange={handleInputChange}
                        min={new Date().toISOString().split('T')[0]}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Pickup Time</label>
                      <input
                        type="time"
                        name="pickupTime"
                        value={formData.pickupTime}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h3>Vehicle Selection</h3>
                  <div className="form-group">
                    <label>Vehicle Class</label>
                    <select
                      value={formData.vehicleClass.name}
                      onChange={(e) => {
                        const vehicles = {
                          'Business Sedan': { name: 'Business Sedan', vehicle: 'Mercedes S-Class', basePrice: 100 },
                          'Luxury SUV': { name: 'Luxury SUV', vehicle: 'Cadillac Escalade', basePrice: 150 },
                          'Executive Van': { name: 'Executive Van', vehicle: 'Mercedes Sprinter', basePrice: 200 }
                        };
                        setFormData(prev => ({
                          ...prev,
                          vehicleClass: vehicles[e.target.value]
                        }));
                      }}
                      required
                    >
                      <option value="Business Sedan">Business Sedan - Mercedes S-Class ($100/hr)</option>
                      <option value="Luxury SUV">Luxury SUV - Cadillac Escalade ($150/hr)</option>
                      <option value="Executive Van">Executive Van - Mercedes Sprinter ($200/hr)</option>
                    </select>
                  </div>
                </div>

                <div className="form-section">
                  <h3>Passenger Information</h3>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>First Name</label>
                      <input
                        type="text"
                        name="passengerInfo.firstName"
                        value={formData.passengerInfo.firstName}
                        onChange={handleInputChange}
                        placeholder="First name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Last Name</label>
                      <input
                        type="text"
                        name="passengerInfo.lastName"
                        value={formData.passengerInfo.lastName}
                        onChange={handleInputChange}
                        placeholder="Last name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        name="passengerInfo.email"
                        value={formData.passengerInfo.email}
                        onChange={handleInputChange}
                        placeholder="Email address"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Phone</label>
                      <input
                        type="tel"
                        name="passengerInfo.phone"
                        value={formData.passengerInfo.phone}
                        onChange={handleInputChange}
                        placeholder="Phone number"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="price-summary">
                  <h3>Estimated Price</h3>
                  <p className="price-value">
                    ${(formData.vehicleClass.basePrice * (formData.rideType === 'hourly' ? formData.duration : 1)).toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-cancel" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <Save size={16} />
                  Create Ride Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Ride Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Ride</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleEditRide}>
              <div className="modal-body">
                <div className="form-section">
                  <h3>Location Details</h3>
                  <div className="form-group">
                    <label>
                      <MapPin size={16} />
                      Pickup Location
                    </label>
                    <input
                      type="text"
                      name="pickupLocation.address"
                      value={formData.pickupLocation.address}
                      onChange={handleInputChange}
                      placeholder="Enter pickup address"
                      required
                    />
                  </div>
                  {formData.rideType !== 'hourly' && (
                    <div className="form-group">
                      <label>
                        <MapPin size={16} />
                        Drop-off Location
                      </label>
                      <input
                        type="text"
                        name="dropoffLocation.address"
                        value={formData.dropoffLocation.address}
                        onChange={handleInputChange}
                        placeholder="Enter drop-off address"
                      />
                    </div>
                  )}
                </div>

                <div className="form-section">
                  <h3>Date & Time</h3>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Pickup Date</label>
                      <input
                        type="date"
                        name="pickupDate"
                        value={formData.pickupDate}
                        onChange={handleInputChange}
                        min={new Date().toISOString().split('T')[0]}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Pickup Time</label>
                      <input
                        type="time"
                        name="pickupTime"
                        value={formData.pickupTime}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h3>Passenger Information</h3>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>First Name</label>
                      <input
                        type="text"
                        name="passengerInfo.firstName"
                        value={formData.passengerInfo.firstName}
                        onChange={handleInputChange}
                        placeholder="First name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Last Name</label>
                      <input
                        type="text"
                        name="passengerInfo.lastName"
                        value={formData.passengerInfo.lastName}
                        onChange={handleInputChange}
                        placeholder="Last name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        name="passengerInfo.email"
                        value={formData.passengerInfo.email}
                        onChange={handleInputChange}
                        placeholder="Email address"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Phone</label>
                      <input
                        type="tel"
                        name="passengerInfo.phone"
                        value={formData.passengerInfo.phone}
                        onChange={handleInputChange}
                        placeholder="Phone number"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-cancel" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <Save size={16} />
                  Update Ride
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpcomingRidesTab;
