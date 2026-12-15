import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useCart } from '../../context/CartContext';
import {
  createProductReview,
  getCustomerToken,
  getProductReviews,
  getProducts,
  Product,
  ProductReview,
  ProductReviewsResponse,
} from '../../services/api';

export default function ProductDetailsScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const router = useRouter();
  const { addToCart } = useCart();

  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewsData, setReviewsData] = useState<ProductReviewsResponse | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadProduct = async () => {
      try {
        setLoading(true);
        setError('');
        setProduct(null);
        setActiveImageIndex(0);

        if (!id) {
          throw new Error('Product ID is missing.');
        }

        const products = await getProducts();

        const selectedProduct = products.find(
          (item) => String(item._id) === String(id)
        );

        if (!selectedProduct) {
          throw new Error('Product not found.');
        }

        if (isMounted) {
          setProduct(selectedProduct);
          setRelatedProducts(
            products.filter(
              (item) =>
                String(item._id) !== String(selectedProduct._id) &&
                (item.category || '').trim().toLowerCase() ===
                  (selectedProduct.category || '').trim().toLowerCase()
            ).slice(0, 6)
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load product.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    let isMounted = true;

    const loadReviews = async () => {
      if (!id) return;

      try {
        setReviewsLoading(true);
        setReviewsError('');

        const result = await getProductReviews(id);

        if (isMounted) {
          setReviewsData(result);
        }
      } catch (err) {
        if (isMounted) {
          setReviewsError(
            err instanceof Error ? err.message : 'Unable to load reviews.'
          );
        }
      } finally {
        if (isMounted) {
          setReviewsLoading(false);
        }
      }
    };

    loadReviews();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const refreshReviews = async () => {
    if (!id) return;

    const result = await getProductReviews(id);
    setReviewsData(result);
    setReviewsError('');
  };

  const handleSubmitReview = async () => {
    if (!product || !id) return;

    try {
      const token = await getCustomerToken();

      if (!token) {
        Alert.alert(
          'Login Required',
          'Please login to submit your product review.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Login',
              onPress: () => router.push({ pathname: '/login', params: { returnTo: 'product', productId: id } }),
            },
          ]
        );
        return;
      }

      if (reviewComment.trim().length < 5) {
        Alert.alert('Review Required', 'Please write at least 5 characters.');
        return;
      }

      setSubmittingReview(true);

      await createProductReview(id, reviewRating, reviewComment);

      setReviewComment('');
      setReviewRating(5);

      await refreshReviews();

      Alert.alert('Thank You', 'Your review was submitted successfully.');
    } catch (err) {
      Alert.alert(
        'Unable to Submit Review',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;

    addToCart(product);

    Alert.alert(
      'Success',
      `${product.name} added to cart!`,
      [
        {
          text: 'Continue Shopping',
          style: 'cancel',
        },
        {
          text: 'View Cart',
          onPress: () => router.push('/cart'),
        },
      ]
    );
  };

  const approvedWellbeingBenefits =
    product?.featured === true
      ? (product.wellbeingBenefits || []).filter(
          (benefit) => benefit.approved === true
        )
      : [];

  const productImages = product
    ? Array.from(
        new Set(
          [product.image, ...(product.images || [])].filter(
            (image): image is string =>
              typeof image === 'string' && image.trim().length > 0
          )
        )
      )
    : [];

  const activeImage = productImages[activeImageIndex] || productImages[0];

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#087F68" />
        <Text style={styles.message}>Loading product...</Text>
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.errorText}>
          {error || 'Product not found.'}
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>← Back to Products</Text>
        </TouchableOpacity>

        <View style={styles.imageContainer}>
          {activeImage ? (
            <Image
              source={{ uri: activeImage }}
              style={styles.productImage}
              resizeMode="contain"
              alt={product.name || 'Product image'}
            />
          ) : (
            <Text style={styles.placeholder}>🪑</Text>
          )}
        </View>

        {productImages.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbnailRow}
          >
            {productImages.map((image, index) => (
              <TouchableOpacity
                key={`${image}-${index}`}
                style={[
                  styles.thumbnailButton,
                  activeImageIndex === index && styles.activeThumbnail,
                ]}
                onPress={() => setActiveImageIndex(index)}
                accessibilityRole="button"
                accessibilityLabel={`View product image ${index + 1}`}
              >
                <Image
                  source={{ uri: image }}
                  style={styles.thumbnailImage}
                  resizeMode="contain"
                  alt={`${product.name || 'Product'} image ${index + 1}`}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <View style={styles.details}>
          <Text style={styles.category}>
            {product.category}
          </Text>

          <Text style={styles.name}>
            {product.name}
          </Text>

          <Text style={styles.price}>
            ₹{product.price}
          </Text>

          <View style={styles.ratingSummary}>
            <Text style={styles.ratingStars}>
              {reviewsData?.totalReviews
                ? `★ ${reviewsData.averageRating.toFixed(1)} / 5`
                : '☆ No ratings yet'}
            </Text>
            <Text style={styles.ratingCount}>
              {reviewsData?.totalReviews || 0} customer reviews
            </Text>
          </View>

          <Text style={styles.heading}>
            Product Description
          </Text>

          <Text style={styles.description}>
            {product.description || 'No description available.'}
          </Text>

          {/* Product Features - Separate from Add to Cart */}
          {product.features && product.features.length > 0 && (
            <View>
              <Text style={styles.heading}>Product Features</Text>

              {product.features.map((feature, index) => (
                <View key={index} style={styles.featureItem}>
                  <Text style={styles.featureIcon}>✓</Text>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Featured Product Wellbeing */}
          {approvedWellbeingBenefits.length > 0 && (
            <View style={styles.wellbeingCard}>
              <Text style={styles.wellbeingTitle}>
                Ergonomics & Wellbeing
              </Text>

              {approvedWellbeingBenefits.map((benefit, index) => (
                <View key={index} style={styles.wellbeingItem}>
                  <Text style={styles.wellbeingIcon}>✓</Text>
                  <View style={styles.wellbeingContent}>
                    <Text style={styles.wellbeingText}>{benefit.text}</Text>
                    {!!benefit.sourceTitle && (
                      <Text style={styles.wellbeingSource}>
                        Source: {benefit.sourceTitle}
                      </Text>
                    )}
                  </View>
                </View>
              ))}

              <Text style={styles.wellbeingNote}>
                General ergonomic information. Individual needs may vary.
              </Text>
            </View>
          )}

          {/* Add to Cart Button */}
          <TouchableOpacity
            style={styles.cartButton}
            activeOpacity={0.8}
            onPress={handleAddToCart}
          >
            <Text style={styles.cartButtonText}>
              Add to Cart
            </Text>
          </TouchableOpacity>

          {/* Genuine Customer Reviews */}
          <View style={styles.reviewsSection}>
            <Text style={styles.heading}>Customer Reviews</Text>

            {reviewsLoading ? (
              <ActivityIndicator size="small" color="#2E7770" />
            ) : reviewsError ? (
              <View>
                <Text style={styles.reviewEmptyText}>{reviewsError}</Text>
                <TouchableOpacity onPress={refreshReviews}>
                  <Text style={styles.retryText}>Try Again</Text>
                </TouchableOpacity>
              </View>
            ) : !reviewsData?.reviews.length ? (
              <Text style={styles.reviewEmptyText}>
                No customer reviews yet. Be the first to share your experience.
              </Text>
            ) : (
              <>
                {reviewsData.reviews.map((review: ProductReview) => (
                  <View key={review._id} style={styles.reviewCard}>
                    <Text style={styles.reviewCustomer}>
                      {review.customerName || 'Customer'}
                    </Text>
                    <Text style={styles.reviewStars}>
                      {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                    </Text>
                    <Text style={styles.reviewComment}>
                      {review.comment}
                    </Text>
                    {!!review.createdAt && (
                      <Text style={styles.reviewDate}>
                        {new Date(review.createdAt).toLocaleDateString()}
                      </Text>
                    )}
                  </View>
                ))}
              </>
            )}

            <Text style={styles.reviewFormTitle}>Write a Review</Text>
            <Text style={styles.reviewLabel}>Your rating</Text>

            <View style={styles.ratingSelector}>
              {[1, 2, 3, 4, 5].map((rating) => (
                <TouchableOpacity
                  key={rating}
                  onPress={() => setReviewRating(rating)}
                  accessibilityLabel={`Rate ${rating} out of 5`}
                >
                  <Text style={[
                    styles.ratingOption,
                    rating <= reviewRating && styles.selectedRatingOption,
                  ]}>
                    ★
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.reviewInput}
              placeholder="Share your experience (5–1000 characters)"
              placeholderTextColor="#84918A"
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />

            <Text style={styles.characterCount}>
              {reviewComment.length}/1000
            </Text>

            <TouchableOpacity
              style={[
                styles.submitReviewButton,
                submittingReview && styles.disabledButton,
              ]}
              onPress={handleSubmitReview}
              disabled={submittingReview}
            >
              <Text style={styles.submitReviewText}>
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.reviewDisclaimer}>
              Reviews are submitted by logged-in customers. Each customer can
              review a product once.
            </Text>
          </View>

          {relatedProducts.length > 0 && (
            <View style={styles.relatedSection}>
              <Text style={styles.heading}>Related Products</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.relatedRow}
              >
                {relatedProducts.map((item) => (
                  <TouchableOpacity
                    key={String(item._id)}
                    style={styles.relatedCard}
                    activeOpacity={0.85}
                    onPress={() =>
                      router.push({
                        pathname: '/product/[id]',
                        params: { id: String(item._id) },
                      })
                    }
                  >
                    {item.image ? (
                      <Image
                        source={{ uri: item.image }}
                        style={styles.relatedImage}
                        resizeMode="contain"
                        alt={item.name || 'Related product'}
                      />
                    ) : (
                      <View style={[styles.relatedImage, styles.relatedPlaceholder]}>
                        <Text style={styles.placeholder}>🪑</Text>
                      </View>
                    )}
                    <Text style={styles.relatedName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.relatedPrice}>₹{item.price}</Text>
                    <Text style={styles.relatedLink}>View Details →</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F8',
  },

  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAF9',
    borderWidth: 1,
    borderColor: '#E5ECE9',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
  },

  featureIcon: {
    color: '#087F68',
    fontSize: 17,
    fontWeight: '700',
    marginRight: 12,
  },

  featureText: {
    color: '#263832',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 21,
    flex: 1,
  },

  wellbeingCard: {
    backgroundColor: '#F5FAF9',
    borderWidth: 1,
    borderColor: '#DCE9E4',
    borderRadius: 16,
    padding: 16,
    marginTop: 24,
  },

  wellbeingTitle: {
    color: '#123C3A',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },

  wellbeingItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },

  wellbeingIcon: {
    color: '#2E7770',
    fontSize: 17,
    fontWeight: '800',
    marginRight: 10,
  },

  wellbeingContent: {
    flex: 1,
  },

  wellbeingText: {
    color: '#263832',
    fontSize: 14,
    lineHeight: 21,
  },

  wellbeingSource: {
    color: '#718078',
    fontSize: 12,
    marginTop: 5,
  },

  wellbeingNote: {
    color: '#718078',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },

  centerContainer: {
    flex: 1,
    backgroundColor: '#F7F9F8',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  message: {
    textAlign: 'center',
    marginTop: 12,
    color: '#64748B',
  },

  backButton: {
    padding: 20,
    alignSelf: 'flex-start',
  },

  backText: {
    color: '#087F68',
    fontSize: 15,
    fontWeight: '700',
  },

  imageContainer: {
    height: 280,
    marginHorizontal: 20,
    backgroundColor: '#EDF5F1',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  productImage: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    fontSize: 90,
  },

  thumbnailRow: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 10,
  },

  thumbnailButton: {
    width: 68,
    height: 68,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DCE9E4',
    backgroundColor: '#FFFFFF',
    padding: 5,
    overflow: 'hidden',
  },

  activeThumbnail: {
    borderColor: '#2E7770',
    borderWidth: 2,
  },

  thumbnailImage: {
    width: '100%',
    height: '100%',
  },

  details: {
    padding: 22,
  },

  category: {
    color: '#84918A',
    fontSize: 13,
    marginBottom: 10,
  },

  name: {
    color: '#18372D',
    fontSize: 27,
    fontWeight: '800',
  },

  price: {
    color: '#087F68',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 15,
  },

  heading: {
    color: '#18372D',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 28,
    marginBottom: 10,
  },

  description: {
    color: '#65736B',
    fontSize: 15,
    lineHeight: 24,
  },

  cartButton: {
    backgroundColor: '#087F68',
    padding: 17,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 30,
  },

  cartButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  ratingSummary: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },

  ratingStars: {
    color: '#D99A55',
    fontSize: 16,
    fontWeight: '800',
  },

  ratingCount: {
    color: '#718078',
    fontSize: 13,
  },

  reviewsSection: {
    marginTop: 30,
    paddingTop: 8,
  },

  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5ECE9',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },

  reviewCustomer: {
    color: '#18372D',
    fontSize: 15,
    fontWeight: '700',
  },

  reviewStars: {
    color: '#D99A55',
    fontSize: 16,
    marginTop: 5,
  },

  reviewComment: {
    color: '#52635A',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },

  reviewDate: {
    color: '#84918A',
    fontSize: 11,
    marginTop: 8,
  },

  reviewEmptyText: {
    color: '#718078',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
  },

  retryText: {
    color: '#2E7770',
    fontWeight: '700',
    marginBottom: 12,
  },

  reviewFormTitle: {
    color: '#18372D',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 22,
    marginBottom: 12,
  },

  reviewLabel: {
    color: '#52635A',
    fontSize: 13,
    marginBottom: 6,
  },

  ratingSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },

  ratingOption: {
    color: '#CBD5D0',
    fontSize: 32,
  },

  selectedRatingOption: {
    color: '#D99A55',
  },

  reviewInput: {
    minHeight: 110,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE9E4',
    borderRadius: 12,
    padding: 13,
    color: '#18372D',
    fontSize: 14,
  },

  characterCount: {
    color: '#84918A',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 5,
  },

  submitReviewButton: {
    backgroundColor: '#123C3A',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginTop: 12,
  },

  disabledButton: {
    opacity: 0.6,
  },

  submitReviewText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  reviewDisclaimer: {
    color: '#84918A',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 10,
  },

  relatedSection: {
    marginTop: 28,
  },

  relatedRow: {
    paddingBottom: 8,
    gap: 12,
  },

  relatedCard: {
    width: 155,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5ECE9',
    borderRadius: 13,
    padding: 10,
  },

  relatedImage: {
    width: '100%',
    height: 105,
    backgroundColor: '#F5FAF9',
    borderRadius: 9,
  },

  relatedPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  relatedName: {
    color: '#18372D',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 9,
    minHeight: 36,
  },

  relatedPrice: {
    color: '#2E7770',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 5,
  },

  relatedLink: {
    color: '#2E7770',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 7,
  },

  errorText: {
    color: '#B42318',
    textAlign: 'center',
    fontSize: 16,
  },
});