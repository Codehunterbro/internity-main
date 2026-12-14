
import { useLocation, Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import AuthLoadingScreen from "@/components/auth/AuthLoadingScreen";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );

    // Check if this might be an auth redirect that ended up as 404
    if (location.hash && (location.hash.includes('access_token') || location.hash.includes('code'))) {
      console.log('Detected auth tokens in URL, redirecting to auth callback');
      navigate('/auth/callback', { replace: true });
      return;
    }

    // Check if this is an auth-related route that should show loading
    if (location.pathname.includes('/auth') || location.search.includes('code=')) {
      console.log('Detected auth-related route, redirecting to auth callback');
      navigate('/auth/callback', { replace: true });
      return;
    }
  }, [location, navigate]);

  // If this looks like an auth callback, show loading screen instead of 404
  if (location.hash && (location.hash.includes('access_token') || location.hash.includes('code')) ||
      location.pathname.includes('/auth') || location.search.includes('code=')) {
    return <AuthLoadingScreen message="Processing authentication..." />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center p-8 max-w-md bg-white rounded-lg shadow-lg">
        <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
        <p className="text-2xl text-gray-700 mb-6">Page not found</p>
        <p className="text-gray-600 mb-8">
          Sorry, the page you are looking for doesn't exist or has been moved.
        </p>
        <Button asChild className="bg-brand-purple hover:bg-brand-purple-hover">
          <Link to="/">Return to Home</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
