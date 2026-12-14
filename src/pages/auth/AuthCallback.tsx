
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import AuthLoadingScreen from '@/components/auth/AuthLoadingScreen';

const AuthCallback = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Processing Google authentication...');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        console.log('Auth callback started');
        setMessage('Verifying your credentials...');
        
        // Let Supabase handle the OAuth callback automatically
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Auth callback error:', error);
          setMessage('Authentication failed. Redirecting...');
          toast.error('Authentication failed', {
            description: error.message
          });
          setTimeout(() => navigate('/login', { replace: true }), 2000);
          return;
        }
        
        if (data?.session) {
          console.log('Successfully authenticated with session:', data.session);
          setMessage('Success! Redirecting to dashboard...');
          toast.success('Successfully logged in with Google');
          
          // Navigate to dashboard
          setTimeout(() => navigate('/dashboard', { replace: true }), 1000);
        } else {
          console.log('No session found after callback');
          setMessage('Authentication incomplete. Redirecting...');
          toast.error('Authentication incomplete', {
            description: 'Please try logging in again'
          });
          setTimeout(() => navigate('/login', { replace: true }), 2000);
        }
      } catch (err) {
        console.error('Unexpected error in auth callback:', err);
        setMessage('An error occurred. Redirecting...');
        toast.error('An unexpected error occurred');
        setTimeout(() => navigate('/login', { replace: true }), 2000);
      }
    };
    
    // Start the auth process with a small delay to let Supabase process the callback
    setTimeout(() => {
      handleAuthCallback();
    }, 100);
  }, [navigate]);

  return <AuthLoadingScreen message={message} showProgress={true} />;
};

export default AuthCallback;
