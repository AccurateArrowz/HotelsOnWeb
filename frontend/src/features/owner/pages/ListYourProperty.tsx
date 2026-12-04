import { useState } from 'react';
import { User } from '@hotelsonweb/shared';
import { useAuth, RequireAuth, RequireRole, LoginForm } from '@features/auth';
import { Modal } from '@shared/components';
import Spinner from '@shared/components/Spinner';
import { uploadFiles } from '@services/mediaUpload';
import { useCreateHotelRequestMutation } from '@features/owner/api';

interface PropertyData {
  name: string;
  description: string;
  street: string;
  city: string;
  country: string;
  businessRegistrationNumber: string;
  amenities: string[];
  images: File[];
}

const ListYourProperty = () => {
  const { user, isAuthenticated } = useAuth();
  const [createHotelRequest] = useCreateHotelRequestMutation();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [propertyData, setPropertyData] = useState<PropertyData>({
    name: '',
    description: '',
    street: '',
    city: '',
    country: '',
    businessRegistrationNumber: '',
    amenities: [],
    images: []
  });
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setPropertyData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    const previews = files.map(file => URL.createObjectURL(file));
    setImagePreviews(previews);
    
    setPropertyData(prev => ({
      ...prev,
      images: files
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError('');
    setSubmitSuccess(false);
    
    try {
      const uploads = await uploadFiles({
        files: propertyData.images,
        folder: '/hotel-requests'
      });

      const imageUrls = uploads.map((u: any) => u.url).filter(Boolean);

      await createHotelRequest({
        name: propertyData.name,
        description: propertyData.description,
        street: propertyData.street,
        city: propertyData.city,
        country: propertyData.country,
        businessRegistrationNumber: propertyData.businessRegistrationNumber,
        amenities: propertyData.amenities,
        imageUrls
      }).unwrap();

      setSubmitSuccess(true);
      setPropertyData({
        name: '',
        description: '',
        street: '',
        city: '',
        country: '',
        businessRegistrationNumber: '',
        amenities: [],
        images: []
      });
      setImagePreviews([]);
    } catch (error: any) {
      console.error('Error submitting property:', error);
      setSubmitError(error?.data?.error || error?.data?.message || 'An error occurred while submitting your property request');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>List Your Property</h1>
        <p>You need to be logged in to list your property.</p>
        <button 
          onClick={() => setShowLoginModal(true)}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '1rem'
          }}
        >
          Login to Continue
        </button>
        <Modal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} size="md" className="login-modal">
          <LoginForm onSuccess={() => setShowLoginModal(false)} />
        </Modal>
      </div>
    );
  }

  if (user && (user as User).role !== 'user') {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>List Your Property</h1>
        <p>You need to have a user account to list properties. Admins cannot list properties</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>List Your Property</h1>
      <p>Fill out the form below to list your property on BookMyHotel.</p>
      
      {submitSuccess && (
        <div style={{
          padding: '1rem',
          backgroundColor: '#d4edda',
          color: '#155724',
          border: '1px solid #c3e6cb',
          borderRadius: '4px',
          marginBottom: '1rem'
        }}>
          Property request submitted successfully! Our team will review your request.
        </div>
      )}
      
      {submitError && (
        <div style={{
          padding: '1rem',
          backgroundColor: '#f8d7da',
          color: '#721c24',
          border: '1px solid #f5c6cb',
          borderRadius: '4px',
          marginBottom: '1rem'
        }}>
          {submitError}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="name" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Property Name *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={propertyData.name}
            onChange={handleInputChange}
            required
            style={{
              width: '100%',
              padding: '0.5rem',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
          />
        </div>
        
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="description" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Description
          </label>
          <textarea
            id="description"
            name="description"
            value={propertyData.description}
            onChange={handleInputChange}
            rows={2}
            style={{
              width: '100%',
              padding: '0.5rem',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '1rem',
              resize: 'vertical',
              minHeight: '60px',
              maxHeight: '160px',
            }}
          />
        </div>
        
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="street" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Street Address *
          </label>
          <input
            type="text"
            id="street"
            name="street"
            value={propertyData.street}
            onChange={handleInputChange}
            required
            style={{
              width: '100%',
              padding: '0.5rem',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
          />
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label htmlFor="city" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
              City *
            </label>
            <input
              type="text"
              id="city"
              name="city"
              value={propertyData.city}
              onChange={handleInputChange}
              required
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '1rem'
              }}
            />
          </div>
          
          <div>
            <label htmlFor="country" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
              Country *
            </label>
            <input
              type="text"
              id="country"
              name="country"
              value={propertyData.country}
              onChange={handleInputChange}
              required
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #ccc',
                borderRadius: '4px',
                fontSize: '1rem'
              }}
            />
          </div>
        </div>
        
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="businessRegistrationNumber" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Business Registration Number *
          </label>
          <input
            type="text"
            id="businessRegistrationNumber"
            name="businessRegistrationNumber"
            value={propertyData.businessRegistrationNumber}
            onChange={handleInputChange}
            required
            placeholder="e.g. 123456789"
            style={{
              width: '100%',
              padding: '0.5rem',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
          />
          <small>Enter your official business or company registration number</small>
        </div>
        
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="images" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Property Images
          </label>
          <input
            type="file"
            id="images"
            name="images"
            onChange={handleImageChange}
            multiple
            accept="image/*"
            style={{
              width: '100%',
              padding: '0.5rem',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
          />
          <small>Upload multiple images of your property (optional)</small>
          
          {imagePreviews.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3>Image Previews:</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                {imagePreviews.map((preview, index) => (
                  <div key={index} style={{ position: 'relative' }}>
                    <img 
                      src={preview} 
                      alt={`Preview ${index}`} 
                      style={{ width: '150px', height: '150px', objectFit: 'cover', borderRadius: '4px' }} 
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        <button 
          type="submit" 
          disabled={isSubmitting}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: isSubmitting ? '#6c757d' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            fontSize: '1rem',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          {isSubmitting ? (
            <>
              <Spinner size="small" />
              <span>Submitting...</span>
            </>
          ) : (
            'Submit Property Request'
          )}
        </button>
      </form>
    </div>
  );
};


export default ListYourProperty;