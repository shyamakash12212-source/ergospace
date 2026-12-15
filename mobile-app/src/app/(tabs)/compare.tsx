
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { getProducts, getProductReviews, Product } from '@/services/api';
import { Image } from 'expo-image';
import AsyncStorage from '@react-native-async-storage/async-storage';

const COMPARE_STORAGE_KEY = 'ergospace_compare';

export default function CompareScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product[]>([]);
  const [isSelectionLoaded, setIsSelectionLoaded] = useState(false);
  const [reviewSummaries, setReviewSummaries] = useState<Record<string, { averageRating: number; totalReviews: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProducts();
    loadSelectedProducts();
  }, []);

  async function loadSelectedProducts() {
    try {
      const saved = await AsyncStorage.getItem(COMPARE_STORAGE_KEY);
      if (saved) {
        const parsed: Product[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setSelected(parsed.filter((item) => item && item._id).slice(0, 3));
        }
      }
    } catch (storageError) {
      console.error('Failed to load comparison:', storageError);
    } finally {
      setIsSelectionLoaded(true);
    }
  }

  useEffect(() => {
    if (!isSelectionLoaded) return;

    AsyncStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify(selected)
    ).catch((storageError) => {
      console.error('Failed to save comparison:', storageError);
    });
  }, [selected, isSelectionLoaded]);

  useEffect(() => {
    let isMounted = true;

    const loadReviewSummaries = async () => {
      const entries = await Promise.all(
        selected.map(async (product) => {
          try {
            const result = await getProductReviews(product._id);
            return [product._id, {
              averageRating: result.averageRating,
              totalReviews: result.totalReviews,
            }] as const;
          } catch {
            return [product._id, null] as const;
          }
        })
      );

      if (isMounted) {
        setReviewSummaries((previous) => {
          const updated = { ...previous };
          entries.forEach(([id, summary]) => {
            if (summary) updated[id] = summary;
            else delete updated[id];
          });
          return updated;
        });
      }
    };

    loadReviewSummaries();

    return () => {
      isMounted = false;
    };
  }, [selected]);

  async function loadProducts() {
    try {
      setLoading(true);
      setError('');
      const data = await getProducts();
      setProducts(data);
    } catch {
      setError('Unable to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function toggleProduct(product: Product) {
    setSelected((previous) => {
      const exists = previous.some((item) => item._id === product._id);

      if (exists) {
        return previous.filter((item) => item._id !== product._id);
      }

      if (previous.length >= 3) {
        setError('You can compare up to 3 products.');
        return previous;
      }

      setError('');
      return [...previous, product];
    });
  }

  function ProductImage({ image }: { image?: string }) {
    return (
      <View style={styles.imageContainer}>
        {image ? (
          <Image
            alt="Product image"
            source={{ uri: image }}
            style={styles.productImage}
            contentFit="contain"
            transition={200}
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderText}>No Image</Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.push('/')}
      >
        <Text style={styles.backButtonText}>← Back to Home</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Compare Products</Text>
      <Text style={styles.subtitle}>
        Select up to 3 ergonomic products to compare.
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#0F766E" />
      ) : error && products.length === 0 ? (
        <View>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.button} onPress={loadProducts}>
            <Text style={styles.buttonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text style={styles.sectionTitle}>Available Products</Text>

          {products.map((product) => {
            const isSelected = selected.some(
              (item) => item._id === product._id
            );

            return (
              <TouchableOpacity
                key={product._id}
                style={[
                  styles.productCard,
                  isSelected && styles.selectedCard,
                ]}
                onPress={() => toggleProduct(product)}
              >
                <ProductImage image={product.image} />

                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.category}>{product.category}</Text>
                  <Text style={styles.price}>
                    ₹{product.price.toLocaleString('en-IN')}
                  </Text>
                </View>

                <Text style={styles.selectText}>
                  {isSelected ? '✓ Selected' : '+ Compare'}
                </Text>
              </TouchableOpacity>
            );
          })}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.comparisonSection}>
            <Text style={styles.sectionTitle}>
              Comparison ({selected.length}/3)
            </Text>

            {selected.length === 0 ? (
              <Text style={styles.emptyText}>
                Select products above to start comparing.
              </Text>
            ) : (
              selected.map((product) => (
                <View key={product._id} style={styles.compareCard}>
                  <ProductImage image={product.image} />

                  <Text style={styles.productName}>{product.name}</Text>

                  <Text style={styles.detail}>
                    Category: {product.category}
                  </Text>

                  <Text style={styles.detail}>
                    Price: ₹{product.price.toLocaleString('en-IN')}
                  </Text>

                  <Text style={styles.detail}>
                    Customer Rating: {reviewSummaries[product._id]
                      ? `★ ${reviewSummaries[product._id].averageRating.toFixed(1)} (${reviewSummaries[product._id].totalReviews} reviews)`
                      : 'No customer reviews yet.'}
                  </Text>

                  <Text style={styles.detail}>
                    Description: {product.description || 'Not available'}
                  </Text>

                  <Text style={styles.comparisonLabel}>Key Features</Text>
                  {product.features && product.features.length > 0 ? (
                    product.features.map((feature, index) => (
                      <Text key={`${product._id}-feature-${index}`} style={styles.detail}>
                        • {feature}
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.detail}>Not available</Text>
                  )}

                  <Text style={styles.comparisonLabel}>
                    Approved Wellbeing Benefits
                  </Text>
                  {product.wellbeingBenefits?.filter((benefit) => benefit.approved).length ? (
                    product.wellbeingBenefits
                      .filter((benefit) => benefit.approved)
                      .map((benefit, index) => (
                        <Text key={`${product._id}-benefit-${index}`} style={styles.detail}>
                          • {benefit.text}
                        </Text>
                      ))
                  ) : (
                    <Text style={styles.detail}>No approved benefits available.</Text>
                  )}

                  <TouchableOpacity
                    onPress={() => toggleProduct(product)}
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}

            {selected.length >= 2 && (
              <Text style={styles.success}>
                {selected.length} products selected for comparison.
              </Text>
            )}

            {selected.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={() => {
                  setSelected([]);
                  setError('');
                }}
              >
                <Text style={styles.buttonText}>Clear Selection</Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F8',
    padding: 20,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginTop: 8,
    marginBottom: 8,
  },
  backButtonText: {
    color: '#2E7770',
    fontSize: 15,
    fontWeight: '700',
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#123B40',
    marginTop: 35,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginTop: 8,
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#123B40',
    marginBottom: 15,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 13,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedCard: {
    borderColor: '#0F766E',
    backgroundColor: '#E6F4F1',
  },
  imageContainer: {
    width: 85,
    height: 85,
    borderRadius: 10,
    backgroundColor: '#F1F5F5',
    overflow: 'hidden',
    marginRight: 12,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 11,
    color: '#64748B',
  },
  productInfo: {
    flex: 1,
    paddingRight: 5,
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#123B40',
  },
  category: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F766E',
    marginTop: 7,
  },
  selectText: {
    color: '#0F766E',
    fontWeight: 'bold',
    fontSize: 12,
  },
  comparisonSection: {
    marginTop: 25,
    marginBottom: 35,
  },
  emptyText: {
    color: '#64748B',
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  compareCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 17,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DCE5E5',
  },
  detail: {
    color: '#475569',
    fontSize: 14,
    marginTop: 8,
  },
  comparisonLabel: {
    color: '#123B40',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 16,
  },
  removeText: {
    color: '#DC2626',
    fontWeight: 'bold',
    marginTop: 14,
  },
  success: {
    color: '#0F766E',
    fontWeight: 'bold',
    marginTop: 12,
  },
  error: {
    color: '#DC2626',
    marginVertical: 12,
  },
  button: {
    backgroundColor: '#0F766E',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearButton: {
    backgroundColor: '#123B40',
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 18,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
