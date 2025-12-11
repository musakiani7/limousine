import { useState, useEffect } from 'react';
import { Clock, MapPin, Car, Download, FileText, User, Phone, Calendar, DollarSign, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { generateInvoicePDF } from '../../utils/invoiceGenerator';
import './DashboardTabs.css';

const RideHistoryTab = () => {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expandedRide, setExpandedRide] = useState(null);

  useEffect(() => {
    fetchRideHistory();
  }, [page]);

  const fetchRideHistory = async () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    console.log('=== RIDE HISTORY DEBUG ===');
    console.log('1. Token exists:', !!token);
    console.log('2. Token preview:', token ? token.substring(0, 20) + '...' : 'NO TOKEN');
    console.log('3. API Base URL:', API_BASE);
    console.log('4. Full URL:', `${API_BASE}/api/dashboard/ride-history?page=${page}&limit=10`);

    if (!token) {
      console.error('❌ NO TOKEN FOUND! User may not be logged in.');
      setLoading(false);
      return;
    }

    try {
      console.log('5. Making fetch request...');
      
      const response = await fetch(`${API_BASE}/api/dashboard/ride-history?page=${page}&limit=10`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('6. Response status:', response.status);
      console.log('7. Response ok:', response.ok);

      const data = await response.json();
      console.log('8. Response data:', data);
      
      if (data.success) {
        console.log('✅ SUCCESS! Rides count:', data.count);
        console.log('9. Rides data:', data.data);
        setRides(data.data || []);
        setTotalPages(data.pages || 1);
        console.log('10. State updated with', data.data?.length || 0, 'rides');
      } else {
        console.error('❌ API returned success: false');
        console.error('Error message:', data.message);
      }
    } catch (error) {
      console.error('❌ FETCH ERROR:', error);
      console.error('Error details:', error.message);
    } finally {
      setLoading(false);
      console.log('=== END DEBUG ===');
    }
  };

  const handleDownloadInvoice = (ride) => {
    try {
      console.log('=== INVOICE GENERATION DEBUG ===');
      console.log('1. Ride data:', ride);
      console.log('2. Booking reference:', ride.bookingReference);
      console.log('3. Calling generateInvoicePDF...');
      
      generateInvoicePDF(ride);
      
      console.log('✅ Invoice generated successfully for:', ride.bookingReference);
      console.log('=== END DEBUG ===');
    } catch (error) {
      console.error('❌ Error generating invoice:', error);
      console.error('Error stack:', error.stack);
      console.error('Error message:', error.message);
      console.error('Ride data that caused error:', ride);
      alert(`Failed to generate invoice: ${error.message}\n\nCheck console (F12) for details.`);
    }
  };

  const toggleRideDetails = (rideId) => {
    setExpandedRide(expandedRide === rideId ? null : rideId);
  };

  if (loading) {
    return <div className="tab-loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="ride-history-tab">
      <div className="tab-header">
        <h1>Ride History</h1>
        <p>{rides.length} past ride{rides.length !== 1 ? 's' : ''}</p>
      </div>

      {rides.length === 0 ? (
        <div className="empty-state">
          <Clock size={64} />
          <h3>No Ride History</h3>
          <p>Your completed rides will appear here.</p>
          <div style={{ marginTop: '20px', padding: '15px', background: '#f0f0f0', borderRadius: '8px', fontSize: '14px', textAlign: 'left' }}>
            <strong>Troubleshooting:</strong>
            <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
              <li>Check browser console (F12) for detailed debug logs</li>
              <li>Verify you are logged in (token should exist)</li>
              <li>Ensure backend server is running on port 5000</li>
              <li>Check if bookings exist in database: <code>node backend/checkBookings.js</code></li>
              <li>Create test booking: <code>node backend/test-booking.js</code></li>
            </ul>
          </div>
        </div>
      ) : (
        <>
          <div className="history-list">
            {rides.map((ride) => (
              <div key={ride._id} className="history-card">
                <div className="history-header">
                  <div className="history-ref">
                    <FileText size={18} />
                    <strong>{ride.bookingReference}</strong>
                  </div>
                  <span className={`status-badge status-${ride.status}`}>
                    {ride.status}
                  </span>
                </div>

                <div className="history-body">
                  <div className="history-date">
                    <Clock size={16} />
                    <span>{new Date(ride.pickupDate).toLocaleDateString('en-US', { 
                      weekday: 'short', 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    })} at {ride.pickupTime}</span>
                  </div>

                  <div className="history-route">
                    <div className="route-item">
                      <MapPin size={16} className="icon-pickup" />
                      <div>
                        <span className="route-label">Pickup</span>
                        <span className="route-address">{ride.pickupLocation.address}</span>
                      </div>
                    </div>
                    {ride.dropoffLocation && (
                      <div className="route-item">
                        <MapPin size={16} className="icon-dropoff" />
                        <div>
                          <span className="route-label">Drop-off</span>
                          <span className="route-address">{ride.dropoffLocation.address}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="history-vehicle">
                    <Car size={16} />
                    <span>{ride.vehicleClass.name} - {ride.vehicleClass.vehicle}</span>
                  </div>

                  {/* Expanded Details */}
                  {expandedRide === ride._id && (
                    <div className="expanded-details">
                      <div className="detail-section">
                        <h4><Info size={16} /> Booking Details</h4>
                        <div className="detail-grid">
                          <div className="detail-item">
                            <span className="detail-label">Booking Type:</span>
                            <span className="detail-value">{ride.rideType || 'One Way'}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Passengers:</span>
                            <span className="detail-value">{ride.passengers || 1}</span>
                          </div>
                          {ride.duration && (
                            <div className="detail-item">
                              <span className="detail-label">Duration:</span>
                              <span className="detail-value">{ride.duration} hours</span>
                            </div>
                          )}
                          {ride.distance && (
                            <div className="detail-item">
                              <span className="detail-label">Distance:</span>
                              <span className="detail-value">{ride.distance} km</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {ride.chauffeur && (
                        <div className="detail-section">
                          <h4><User size={16} /> Chauffeur Information</h4>
                          <div className="detail-grid">
                            <div className="detail-item">
                              <span className="detail-label">Name:</span>
                              <span className="detail-value">
                                {ride.chauffeur.firstName} {ride.chauffeur.lastName}
                              </span>
                            </div>
                            <div className="detail-item">
                              <span className="detail-label">Phone:</span>
                              <span className="detail-value">{ride.chauffeur.phone}</span>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="detail-section">
                        <h4><DollarSign size={16} /> Payment Details</h4>
                        <div className="detail-grid">
                          <div className="detail-item">
                            <span className="detail-label">Base Fare:</span>
                            <span className="detail-value">${ride.basePrice?.toFixed(2) || '0.00'}</span>
                          </div>
                          {ride.additionalCharges > 0 && (
                            <div className="detail-item">
                              <span className="detail-label">Additional Charges:</span>
                              <span className="detail-value">${ride.additionalCharges.toFixed(2)}</span>
                            </div>
                          )}
                          {ride.discount > 0 && (
                            <div className="detail-item">
                              <span className="detail-label">Discount:</span>
                              <span className="detail-value">-${ride.discount.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="detail-item">
                            <span className="detail-label">Payment Method:</span>
                            <span className="detail-value">{ride.paymentMethod || 'Card'}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Payment Status:</span>
                            <span className={`payment-status ${ride.paymentStatus}`}>
                              {ride.paymentStatus || 'Paid'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {ride.specialRequests && (
                        <div className="detail-section">
                          <h4><Info size={16} /> Special Requests</h4>
                          <p className="special-requests">{ride.specialRequests}</p>
                        </div>
                      )}

                      <div className="detail-section">
                        <h4><Calendar size={16} /> Timeline</h4>
                        <div className="timeline">
                          <div className="timeline-item">
                            <span className="timeline-label">Booked:</span>
                            <span className="timeline-value">
                              {new Date(ride.createdAt).toLocaleString()}
                            </span>
                          </div>
                          {ride.completedAt && (
                            <div className="timeline-item">
                              <span className="timeline-label">Completed:</span>
                              <span className="timeline-value">
                                {new Date(ride.completedAt).toLocaleString()}
                              </span>
                            </div>
                          )}
                          {ride.cancelledAt && (
                            <div className="timeline-item">
                              <span className="timeline-label">Cancelled:</span>
                              <span className="timeline-value">
                                {new Date(ride.cancelledAt).toLocaleString()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="history-footer">
                  <div className="history-price">
                    <span className="price-label">Total Paid</span>
                    <span className="price-value">${ride.totalPrice.toFixed(2)}</span>
                  </div>
                  <div className="history-actions">
                    <button 
                      className="btn-details"
                      onClick={() => toggleRideDetails(ride._id)}
                    >
                      {expandedRide === ride._id ? (
                        <>
                          <ChevronUp size={16} />
                          Hide Details
                        </>
                      ) : (
                        <>
                          <ChevronDown size={16} />
                          View Details
                        </>
                      )}
                    </button>
                    <button 
                      className="btn-download"
                      onClick={() => handleDownloadInvoice(ride)}
                    >
                      <Download size={16} />
                      Invoice
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button 
                className="btn-page"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span className="page-info">Page {page} of {totalPages}</span>
              <button 
                className="btn-page"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RideHistoryTab;
