import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const GoogleCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const handleCallback = async () => {
      // Get token from URL hash (Google OAuth returns it in hash)
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const accessToken = params.get('access_token');
      const error = searchParams.get('error');

      if (error) {
        alert('Google login failed: ' + error);
        navigate('/login');
        return;
      }

      if (accessToken) {
        try {
          const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          
          // Send Google token to backend for verification
          const response = await fetch(`${API_BASE}/api/auth/google?token=${accessToken}`, {
            redirect: 'follow'
          });
          
          // The backend redirects back, so parse the redirect URL
          const redirectUrl = new URL(response.url);
          const jwtToken = redirectUrl.searchParams.get('token');
          const backendError = redirectUrl.searchParams.get('error');

          if (backendError) {
            alert('Google login failed: ' + backendError);
            navigate('/login');
            return;
          }

          if (jwtToken) {
            // Store JWT token
            localStorage.setItem('token', jwtToken);
            
            // Fetch customer data
            const userResponse = await fetch(`${API_BASE}/api/auth/me`, {
              headers: {
                'Authorization': `Bearer ${jwtToken}`
              }
            });

            const userData = await userResponse.json();
            
            if (userData.success && userData.customer) {
              localStorage.setItem('user', JSON.stringify(userData.customer));
            }
            
            // Check for pending booking
            const pendingBooking = sessionStorage.getItem('pendingBooking');
            if (pendingBooking) {
              const booking = JSON.parse(pendingBooking);
              sessionStorage.removeItem('pendingBooking');
              navigate('/checkout', { state: { booking } });
            } else {
              navigate('/dashboard');
            }
          }
        } catch (err) {
          console.error('Error during Google login:', err);
          alert('Failed to complete login. Please try again.');
          navigate('/login');
        }
      } else {
        // No token found, redirect back to login
        navigate('/login');
      }
    };

    handleCallback();
  }, [navigate, searchParams]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      gap: '1rem'
    }}>
      <div style={{
        width: '50px',
        height: '50px',
        border: '4px solid #f3f3f3',
        borderTop: '4px solid #d4af37',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
      }}></div>
      <p style={{ fontSize: '1.2rem', color: '#666' }}>Completing Google Sign In...</p>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default GoogleCallback;
