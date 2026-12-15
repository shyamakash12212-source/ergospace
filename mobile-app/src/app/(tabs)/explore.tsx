import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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

import { useCart } from '../../context/CartContext';
import {
  getProducts,
  getProductReviews,
  Product,
} from '../../services/api';

const COLORS = {
  primary: '#123C3A',
  secondary: '#2E7770',
  background: '#F5FAF9',
  border: '#E7EDE9',
  accent: '#D99A55',
  muted: '#788782',
  white: '#FFFFFF',
};

const CATEGORIES = [
  'All',
  'Laptop Stands',
  'Ergonomic Chairs',
  'Desk Accessories',
  'Mouse & Wrist Support',
  'Monitor Risers',
];

const SORT_OPTIONS = [
  { label: 'Featured', value: 'featured' },
  { label: 'Price: Low to High', value: 'price-low' },
  { label: 'Price: High to Low', value: 'price-high' },
  { label: 'Name: A to Z', value: 'name' },
];

type ReviewSummary = {
  averageRating: number;
  totalReviews: number;
};

export default function ExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const { cartCount, addToCart } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Record<string, ReviewSummary>>({});
  const [search, setSearch] = useState('');
  const category =
    typeof params.category === 'string' &&
    CATEGORIES.includes(params.category)
      ? params.category
      : 'All';

  const setCategory = (nextCategory: string) => {
    router.setParams({
      category: nextCategory === 'All' ? undefined : nextCategory,
    });
  };
  const [sort, setSort] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoading(true);
        setError('');
      }
      const data = await getProducts();
      setProducts(data);
    } catch (err) {
      console.error('Explore loading error:', err);
      setError('Unable to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    getProducts()
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((err) => {
        console.error('Explore loading error:', err);
        if (active) setError('Unable to load products. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadReviews = async () => {
      const results = await Promise.all(
        products.map(async (product) => {
          try {
            const result = await getProductReviews(product._id);
            return {
              id: product._id,
              summary: {
                averageRating: result.averageRating,
                totalReviews: result.totalReviews,
              },
            };
          } catch {
            return null;
          }
        })
      );

      if (!active) return;

      const summaries: Record<string, ReviewSummary> = {};
      results.forEach((result) => {
        if (result) summaries[result.id] = result.summary;
      });

      setReviews(summaries);
    };

    loadReviews();

    return () => {
      active = false;
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const name = product.name?.toLowerCase() ?? '';
      const cat = product.category?.toLowerCase() ?? '';
      const description = product.description?.toLowerCase() ?? '';
      const features = (product.features ?? []).join(' ').toLowerCase();

      const matchesSearch =
        !searchText ||
        name.includes(searchText) ||
        cat.includes(searchText) ||
        description.includes(searchText) ||
        features.includes(searchText);

      const matchesCategory =
        category === 'All' ||
        (category === 'Laptop Stands' &&
          (cat === 'laptop accessories' || name.includes('laptop stand'))) ||
        (category === 'Ergonomic Chairs' &&
          (cat === 'furniture' || name.includes('chair'))) ||
        (category === 'Desk Accessories' &&
          cat === 'desk accessories') ||
        (category === 'Mouse & Wrist Support' &&
          (name.includes('wrist') ||
            name.includes('mouse') ||
            name.includes('mousepad'))) ||
        (category === 'Monitor Risers' &&
          (name.includes('monitor') || cat.includes('monitor')));

      return matchesSearch && matchesCategory;
    });

    switch (sort) {
      case 'price-low':
        return filtered.sort((a, b) => a.price - b.price);
      case 'price-high':
        return filtered.sort((a, b) => b.price - a.price);
      case 'name':
        return filtered.sort((a, b) => a.name.localeCompare(b.name));
      case 'featured':
      default:
        // Website preserves the original backend product order.
        return filtered;
    }
  }, [products, search, category, sort]);

  const openProduct = (id: string) => {
    router.push({
      pathname: '/product/[id]',
      params: { id },
    });
  };

  const handleAddToCart = (product: Product) => {
    addToCart(product);
    Alert.alert(
      'Added to Cart',
      `${product.name} has been added to your cart.`,
      [
        { text: 'Continue Shopping', style: 'cancel' },
        {
          text: 'View Cart',
          onPress: () => router.push('/cart'),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerText}>
              <Text style={styles.logo}>Explore ErgoSpace</Text>
              <Text style={styles.subtitle}>
                Find the perfect products for your workspace.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.cartButton}
              onPress={() => router.push('/cart')}
              accessibilityLabel={`Open cart, ${cartCount} items`}
            >
              <Text style={styles.cartIcon}>🛒</Text>
              <Text style={styles.cartLabel}>Cart</Text>
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {cartCount > 99 ? '99+' : cartCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search products, categories, features..."
            placeholderTextColor="#899994"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearSearch}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Browse Categories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryButton,
                  category === item && styles.selectedCategory,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === item && styles.selectedText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sort Products</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {SORT_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.categoryButton,
                  sort === option.value && styles.selectedCategory,
                ]}
                onPress={() => setSort(option.value)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    sort === option.value && styles.selectedText,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>All Products</Text>
            <Text style={styles.count}>
              {filteredProducts.length} Products
            </Text>
          </View>

          {category !== 'All' && (
            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>Showing: {category}</Text>
              <TouchableOpacity onPress={() => setCategory('All')}>
                <Text style={styles.clearFilter}>Clear filter</Text>
              </TouchableOpacity>
            </View>
          )}

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={COLORS.secondary} />
              <Text style={styles.info}>Loading products...</Text>
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.error}>{error}</Text>
              <TouchableOpacity
                style={styles.retry}
                onPress={() => loadProducts(true)}
              >
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : filteredProducts.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.info}>
                Try another search term or category.
              </Text>
              <TouchableOpacity
                style={styles.retry}
                onPress={() => {
                  setSearch('');
                  setCategory('All');
                }}
              >
                <Text style={styles.retryText}>Clear Filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.grid}>
              {filteredProducts.map((product) => {
                const summary = reviews[product._id];

                return (
                  <View key={product._id} style={styles.card}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => openProduct(product._id)}
                    >
                      {product.image ? (
                        <Image
                          source={{ uri: product.image }}
                          alt={product.name || 'Product image'}
                          style={styles.image}
                          resizeMode="contain"
                        />
                      ) : (
                        <View style={styles.placeholder}>
                          <Text style={styles.placeholderIcon}>◇</Text>
                          <Text style={styles.placeholderText}>No Image</Text>
                        </View>
                      )}
                    </TouchableOpacity>

                    <View style={styles.productInfo}>
                      <Text style={styles.productCategory} numberOfLines={1}>
                        {product.category}
                      </Text>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => openProduct(product._id)}
                      >
                        <Text style={styles.productName} numberOfLines={2}>
                          {product.name}
                        </Text>
                      </TouchableOpacity>

                      <View style={styles.ratingRow}>
                        {summary && summary.totalReviews > 0 ? (
                          <>
                            <Text style={styles.stars}>
                              {'★'.repeat(
                                Math.max(
                                  0,
                                  Math.min(5, Math.round(summary.averageRating))
                                )
                              )}
                            </Text>
                            <Text style={styles.ratingValue}>
                              {summary.averageRating.toFixed(1)}
                            </Text>
                            <Text style={styles.reviewCount}>
                              ({summary.totalReviews} reviews)
                            </Text>
                          </>
                        ) : (
                          <Text style={styles.noReviews}>
                            No reviews yet
                          </Text>
                        )}
                      </View>

                      <Text style={styles.description} numberOfLines={2}>
                        {product.description || 'Explore this workspace product.'}
                      </Text>

                      <Text style={styles.price}>
                        ₹{product.price.toLocaleString('en-IN')}
                      </Text>

                      <TouchableOpacity
                        style={styles.detailsButton}
                        onPress={() => openProduct(product._id)}
                      >
                        <Text style={styles.detailsText}>View Details →</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => handleAddToCart(product)}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.addButtonText}>Add to Cart</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>ErgoSpace</Text>
          <Text style={styles.footerText}>
            © 2026 ErgoSpace. Designed for better workspaces.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 18,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: {
    flex: 1,
  },
  logo: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 7,
  },
  cartButton: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 62,
  },
  cartIcon: {
    fontSize: 19,
  },
  cartLabel: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  cartBadge: {
    position: 'absolute',
    top: -7,
    right: -7,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  searchBox: {
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 14,
    height: 50,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIcon: {
    fontSize: 24,
    color: COLORS.secondary,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primary,
  },
  clearSearch: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    marginTop: 25,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 15,
  },
  categoryButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 25,
    marginRight: 10,
  },
  selectedCategory: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedText: {
    color: COLORS.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  count: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 15,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  filterLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },
  clearFilter: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: 15,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  image: {
    width: '100%',
    height: 145,
    backgroundColor: '#EDF4F1',
  },
  placeholder: {
    height: 145,
    backgroundColor: '#EDF4F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderIcon: {
    fontSize: 42,
    color: COLORS.secondary,
  },
  placeholderText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  productInfo: {
    padding: 11,
  },
  productCategory: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 7,
    textTransform: 'uppercase',
  },
  productName: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
    minHeight: 38,
  },
  ratingRow: {
    minHeight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 3,
    marginTop: 5,
  },
  stars: {
    color: COLORS.accent,
    fontSize: 12,
  },
  ratingValue: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  reviewCount: {
    color: COLORS.muted,
    fontSize: 9,
  },
  noReviews: {
    color: '#9AA6A1',
    fontSize: 10,
  },
  description: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    minHeight: 34,
    marginTop: 7,
  },
  price: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
  detailsButton: {
    marginTop: 8,
    paddingVertical: 5,
  },
  detailsText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  addButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 7,
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 35,
  },
  info: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  emptyTitle: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  error: {
    color: '#B42318',
    textAlign: 'center',
  },
  retry: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 8,
    marginTop: 15,
  },
  retryText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  footer: {
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    paddingVertical: 25,
    marginTop: 25,
  },
  footerTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '800',
  },
  footerText: {
    color: COLORS.border,
    fontSize: 11,
    marginTop: 7,
  },
});
