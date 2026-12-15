
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = 'https://ergospace-backend.onrender.com/api';

export interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  description?: string;
  image?: string;
  images?: string[];
  features?: string[];
  featured?: boolean;
  wellbeingBenefits?: {
    text: string;
    sourceTitle?: string;
    sourceUrl?: string;
    generatedBy?: 'ai' | 'rule' | 'admin';
    approved: boolean;
  }[];
}

export interface Offer {
  _id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  category?: string;
  ctaText?: string;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  displayOrder?: number;
}

export interface OrderRequest {
  customer: {
    name: string;
    phone: string;
    address: string;
  };
  items: {
    productId: string;
    quantity: number;
  }[];
}

export interface OrderResponse {
  message: string;
  order: {
    _id: string;
    totalAmount: number;
    status: string;
  };
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
}

export interface CustomerAuthResponse {
  message: string;
  token: string;
  customer: Customer;
}

const TOKEN_KEY = 'ergospace_customer_token';
const CUSTOMER_KEY = 'ergospace_customer_profile';

export async function saveCustomerProfile(customer: Customer): Promise<void> {
  await SecureStore.setItemAsync(
    CUSTOMER_KEY,
    JSON.stringify(customer)
  );
}

export async function getCustomerProfile(): Promise<Customer | null> {
  const profile = await SecureStore.getItemAsync(CUSTOMER_KEY);
  return profile ? JSON.parse(profile) as Customer : null;
}

export async function getCustomerToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function saveCustomerToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function removeCustomerToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(CUSTOMER_KEY);
}

export async function customerSignup(
  name: string,
  phone: string,
  password: string
): Promise<CustomerAuthResponse> {
  const response = await fetch(`${API_BASE_URL}/customer/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Signup failed');
  }

  await saveCustomerToken(data.token);
  await saveCustomerProfile(data.customer);
  return data;
}

export async function customerLogin(
  phone: string,
  password: string
): Promise<CustomerAuthResponse> {
  const response = await fetch(`${API_BASE_URL}/customer/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  await saveCustomerToken(data.token);
  await saveCustomerProfile(data.customer);
  return data;
}

export async function getProducts(): Promise<Product[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/products`);

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.products ?? [];
  } catch (error) {
    console.error('Failed to fetch products:', error);
    throw error;
  }
}

// Existing guest checkout — preserved
export async function createOrder(
  orderData: OrderRequest
): Promise<OrderResponse> {
  const response = await fetch(`${API_BASE_URL}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `Order API error: ${response.status}`);
  }

  return data;
}

export async function createCustomerOrder(orderData: {
  address: string;
  items: {
    productId: string;
    quantity: number;
  }[];
}): Promise<OrderResponse> {
  const token = await getCustomerToken();

  if (!token) {
    throw new Error('Please login to place this order');
  }

  const response = await fetch(`${API_BASE_URL}/customer/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(orderData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `Order API error: ${response.status}`);
  }

  return data;
}

export async function getCustomerOrders() {
  const token = await getCustomerToken();

  if (!token) {
    throw new Error('Please login first');
  }

  const response = await fetch(`${API_BASE_URL}/customer/orders`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Could not fetch order history');
  }

  return data;
}

export async function cancelCustomerOrder(
  orderId: string,
  reason: string
) {
  const token = await getCustomerToken();

  if (!token) {
    throw new Error('Please login first');
  }

  const cleanReason = reason.trim();

  if (cleanReason.length < 3 || cleanReason.length > 500) {
    throw new Error('Cancellation reason must be between 3 and 500 characters.');
  }

  const response = await fetch(
    `${API_BASE_URL}/customer/orders/${orderId}/cancel`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason: cleanReason }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to cancel this order.');
  }

  return data;
}

export async function requestCustomerReturn(
  orderId: string,
  reason: string
) {
  const token = await getCustomerToken();

  if (!token) {
    throw new Error('Please login first');
  }

  const cleanReason = reason.trim();

  if (cleanReason.length < 3 || cleanReason.length > 500) {
    throw new Error('Return reason must be between 3 and 500 characters.');
  }

  const response = await fetch(
    `${API_BASE_URL}/customer/orders/${orderId}/return`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason: cleanReason }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to submit return request.');
  }

  return data;
}


export interface ContactEnquiryRequest {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

export async function submitContactEnquiry(
  enquiry: ContactEnquiryRequest
): Promise<{ message: string; enquiryId: string }> {
  const cleanEnquiry = {
    name: enquiry.name.trim(),
    email: enquiry.email.trim().toLowerCase(),
    phone: (enquiry.phone || '').replace(/\D/g, ''),
    subject: enquiry.subject.trim(),
    message: enquiry.message.trim(),
  };

  if (cleanEnquiry.name.length < 2 || cleanEnquiry.name.length > 80) {
    throw new Error('Name must be between 2 and 80 characters.');
  }

  if (
    cleanEnquiry.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEnquiry.email)
  ) {
    throw new Error('Please enter a valid email address.');
  }

  if (cleanEnquiry.phone && cleanEnquiry.phone.length !== 10) {
    throw new Error('Please enter a valid 10-digit phone number.');
  }

  if (cleanEnquiry.subject.length < 3 || cleanEnquiry.subject.length > 120) {
    throw new Error('Subject must be between 3 and 120 characters.');
  }

  if (cleanEnquiry.message.length < 10 || cleanEnquiry.message.length > 2000) {
    throw new Error('Message must be between 10 and 2000 characters.');
  }

  const response = await fetch(`${API_BASE_URL}/contact`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cleanEnquiry),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to submit your enquiry.');
  }

  return data;
}

// Product review types
export interface ProductReview {
  _id: string;
  product: string;
  customer: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface ProductReviewsResponse {
  reviews: ProductReview[];
  totalReviews: number;
  averageRating: number;
}

// Fetch genuine reviews and rating summary for a product
export async function getProductReviews(
  productId: string
): Promise<ProductReviewsResponse> {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/reviews`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to load product reviews.');
  }

  return data;
}

// Submit a review — customer login required
export async function createProductReview(
  productId: string,
  rating: number,
  comment: string
): Promise<{ message: string; review: ProductReview }> {
  const token = await getCustomerToken();

  if (!token) {
    throw new Error('Please login to submit a review.');
  }

  const cleanComment = comment.trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Please select a rating between 1 and 5.');
  }

  if (cleanComment.length < 5 || cleanComment.length > 1000) {
    throw new Error('Review must contain between 5 and 1000 characters.');
  }

  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/reviews`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        rating,
        comment: cleanComment,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to submit review.');
  }

  return data;
}


export async function getOffers(): Promise<Offer[]> {
  try {
    const offersApiUrl = `${API_BASE_URL}/offers`;
    const response = await fetch(offersApiUrl);
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.offers) ? data.offers : [];
  } catch (error) {
    console.error('Failed to fetch offers:', error);
    return [];
  }
}
