import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
  getCustomerToken,
  getCustomerProfile,
  removeCustomerToken,
  Customer,
  Product,
} from '../../services/api';

const CATEGORIES = [
  { name: 'Laptop Stands', icon: '💻', filter: 'stands' },
  { name: 'Ergonomic Chairs', icon: '🪑', filter: 'chairs' },
  { name: 'Desk Accessories', icon: '🖥️', filter: 'desk' },
  { name: 'Mouse & Wrist Support', icon: '🖱️', filter: 'wrist' },
  { name: 'Monitor Risers', icon: '🖥️', filter: 'monitor' },
];

const WHY_ERGOSPACE = [
  {
    icon: '🌿',
    title: 'Comfort Focused',
    description: 'Everyday workspace comfort.',
  },
  {
    icon: '✨',
    title: 'Quality Selection',
    description: 'Thoughtfully selected essentials.',
  },
  {
    icon: '🔎',
    title: 'Easy Comparison',
    description: 'Compare products with ease.',
  },
  {
    icon: '💻',
    title: 'Work Smarter',
    description: 'Build a productive workspace.',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { cartCount, addToCart } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [reviewSummaries, setReviewSummaries] = useState<
    Record<string, { averageRating: number; totalReviews: number }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadCustomer = async () => {
        try {
          const [token, profile] = await Promise.all([
            getCustomerToken(),
            getCustomerProfile(),
          ]);

          if (active) {
            setCustomer(token && profile ? profile : null);
          }
        } catch {
          if (active) setCustomer(null);
        }
      };

      void loadCustomer();

      return () => {
        active = false;
      };
    }, [])
  );

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const result = await getProducts();
      setProducts(result);
    } catch {
      setError('Unable to load products right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        const featuredProduct = product as Product & { featured?: boolean };
        return featuredProduct.featured === true;
      })
      .filter((product) => {
        const searchText = search.trim().toLowerCase();

        const matchesSearch =
          !searchText ||
          product.name.toLowerCase().includes(searchText) ||
          product.category.toLowerCase().includes(searchText) ||
          (product.description || '').toLowerCase().includes(searchText);

        const name = product.name.toLowerCase();
        const category = product.category.toLowerCase();
        const description = (product.description || '').toLowerCase();

        let matchesCategory = true;

        if (selectedCategory === 'Laptop Stands') {
          matchesCategory =
            name.includes('stand') ||
            category.includes('stand') ||
            category.includes('laptop accessories');
        } else if (selectedCategory === 'Ergonomic Chairs') {
          matchesCategory =
            name.includes('chair') ||
            category.includes('chair') ||
            category.includes('furniture');
        } else if (selectedCategory === 'Desk Accessories') {
          matchesCategory =
            category.includes('desk accessories') ||
            name.includes('desk');
        } else if (selectedCategory === 'Mouse & Wrist Support') {
          matchesCategory =
            name.includes('wrist') ||
            name.includes('mouse') ||
            description.includes('wrist') ||
            description.includes('mouse pad') ||
            category.includes('wrist');
        } else if (selectedCategory === 'Monitor Risers') {
          matchesCategory =
            name.includes('monitor') ||
            category.includes('monitor') ||
            description.includes('monitor riser');
        }

        return matchesSearch && matchesCategory;
      });
  }, [products, search, selectedCategory]);

  const heroProducts = useMemo(
    () => products.filter((product) => Boolean(product.image || product.images?.length)).slice(0, 4),
    [products]
  );

  const visibleFeaturedProducts = useMemo(() => {
    if (!filteredProducts.length) return [];
    const count = Math.min(4, filteredProducts.length);
    return Array.from(
      { length: count },
      (_, index) => filteredProducts[(featuredIndex + index) % filteredProducts.length]
    );
  }, [filteredProducts, featuredIndex]);

  useEffect(() => {
    setHeroIndex(0);
  }, [heroProducts.length]);

  useEffect(() => {
    if (heroProducts.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroProducts.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [heroProducts.length]);

  useEffect(() => {
    setFeaturedIndex(0);
  }, [search, selectedCategory]);

  useEffect(() => {
    if (filteredProducts.length <= 4) return;
    const timer = setInterval(() => {
      setFeaturedIndex((current) => (current + 1) % filteredProducts.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [filteredProducts.length]);

  useEffect(() => {
    let active = true;
    Promise.all(
      filteredProducts.map(async (product) => {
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
    ).then((results) => {
      if (!active) return;
      setReviewSummaries((current) => {
        const updated = { ...current };
        results.forEach(([id, summary]) => {
          if (summary) updated[id] = summary;
        });
        return updated;
      });
    });
    return () => {
      active = false;
    };
  }, [filteredProducts]);

  const openProduct = (id: string) => {
    router.push({
      pathname: '/product/[id]',
      params: { id },
    });
  };

  const openExplore = () => {
    router.push('/explore');
  };

  const openCart = () => {
    router.push('/cart');
  };

  const openCompare = () => {
    router.push('/(tabs)/compare');
  };

  const openCategory = (category: string) => {
    router.push({ pathname: '/(tabs)/explore', params: { category } });
  };

  const navigateFromAccountMenu = (
    route:
      | '/login'
      | '/signup'
      | '/about'
      | '/account'
      | '/orders'
      | '/cart'
      | '/contact'
      | '/faq'
  ) => {
    setAccountMenuOpen(false);
    router.push(route);
  };

  const handleHomeLogout = async () => {
    try {
      await removeCustomerToken();
      setCustomer(null);
      setAccountMenuOpen(false);
      Alert.alert('Signed out', 'You have signed out successfully.');
    } catch {
      Alert.alert('Unable to sign out', 'Please try again.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ANNOUNCEMENT BAR */}
      <View style={styles.announcementBar}>
        <Text style={styles.announcementText}>🚚 Free Shipping above ₹2000</Text>
        <Text style={styles.announcementText}>🛡️ 30-Day Money-Back Guarantee</Text>
        <TouchableOpacity onPress={() => router.push('/contact')}>
          <Text style={styles.announcementLink}>🎧 24/7 Support</Text>
        </TouchableOpacity>
      </View>

      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity
          style={styles.logoContainer}
          onPress={() => {
            setSelectedCategory('All');
            setSearch('');
          }}
          activeOpacity={0.8}
        >
          <Image
            source={require('../../../assets/images/ergospace-logo.webp')}
            style={styles.logo}
            resizeMode="contain"
          />
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setAccountMenuOpen((open) => !open)}
            activeOpacity={0.8}
          >
            <Text style={styles.headerButtonText}>
              Account {accountMenuOpen ? '⌃' : '⌄'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cartButton}
            onPress={openCart}
          >
            <Text style={styles.cartIcon}>🛒</Text>
            <Text style={styles.cartButtonText}>Cart</Text>
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {accountMenuOpen && (
        <View style={styles.accountMenu}>
          {customer ? (
            <>
              <View style={styles.accountMenuHeader}>
                <Text style={styles.accountMenuEyebrow}>SIGNED IN AS</Text>
                <Text style={styles.accountMenuName} numberOfLines={1}>
                  {customer.name}
                </Text>
                <Text style={styles.accountMenuWelcome}>
                  Welcome to ErgoSpace
                </Text>
              </View>

              <View style={styles.accountMenuLinks}>
                {([
                  { icon: '👤', label: 'My Profile', route: '/account' },
                  { icon: '📦', label: 'My Orders', route: '/orders' },
                  { icon: '🛒', label: 'Shopping Cart', route: '/cart' },
                  { icon: '🎧', label: 'Customer Support', route: '/contact' },
                  { icon: 'ℹ️', label: 'About ErgoSpace', route: '/about' },
                  { icon: '❓', label: 'FAQs', route: '/faq' },
                ] as const).map((item) => (
                  <TouchableOpacity
                    key={item.label}
                    style={styles.accountMenuItem}
                    onPress={() => navigateFromAccountMenu(item.route)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.accountMenuIcon}>{item.icon}</Text>
                    <Text style={styles.accountMenuLabel}>{item.label}</Text>
                    <Text style={styles.accountMenuArrow}>›</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.accountMenuDivider} />
              <TouchableOpacity
                style={styles.accountMenuLogout}
                onPress={handleHomeLogout}
                activeOpacity={0.75}
              >
                <Text style={styles.accountMenuLogoutText}>↪  Sign Out</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.accountMenuGuest}>
              <Text style={styles.accountMenuGuestTitle}>
                Welcome to ErgoSpace
              </Text>
              <Text style={styles.accountMenuWelcome}>
                Login to manage your account and orders.
              </Text>
              <TouchableOpacity
                style={styles.accountMenuPrimary}
                onPress={() => navigateFromAccountMenu('/login')}
              >
                <Text style={styles.accountMenuPrimaryText}>Login</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.accountMenuSecondary}
                onPress={() => navigateFromAccountMenu('/signup')}
              >
                <Text style={styles.accountMenuSecondaryText}>
                  Create an Account
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.accountMenuAbout}
                onPress={() => navigateFromAccountMenu('/about')}
              >
                <Text style={styles.accountMenuLabel}>About ErgoSpace</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* SEARCH */}
      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search ergonomic products..."
          placeholderTextColor="#87938F"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearSearch}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* HERO */}
      <View style={styles.hero}>
        <View style={styles.heroContent}>
          <Text style={styles.heroLabel}>YOUR ERGONOMIC PARTNER</Text>

          <Text style={styles.heroTitle}>
            Work Better.{' '}
            <Text style={styles.heroTitleAccent}>Feel Better.</Text>
          </Text>

          <Text style={styles.heroDescription}>
            Discover ergonomic desk accessories designed to help you work
            comfortably, stay focused and build a better workspace.
          </Text>

          <View style={styles.heroButtons}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={openExplore}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryButtonText}>Explore Products →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.push('/about')}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryButtonText}>Learn More</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.trustRow}>
            <Text style={styles.trustText}>✓ Comfort focused</Text>
            <Text style={styles.trustText}>✓ Quality selection</Text>
            <Text style={styles.trustText}>✓ Easy shopping</Text>
          </View>
        </View>

        <View style={styles.heroIllustration}>
          {heroProducts.length > 0 ? (
            <>
              {(() => {
                const product = heroProducts[heroIndex % heroProducts.length];
                const imageUri = product.image || product.images?.[0];
                return (
                  <TouchableOpacity
                    style={styles.heroSlide}
                    onPress={() => openProduct(product._id)}
                    activeOpacity={0.9}
                  >
                    {imageUri ? (
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.heroProductImage}
                        resizeMode="contain"
                      />
                    ) : null}
                    <Text style={styles.illustrationTitle}>{product.category}</Text>
                    <Text style={styles.heroProductName} numberOfLines={2}>
                      {product.name}
                    </Text>
                    <Text style={styles.illustrationDescription}>View Product →</Text>
                  </TouchableOpacity>
                );
              })()}
              {heroProducts.length > 1 && (
                <View style={styles.heroSlideControls}>
                  <TouchableOpacity
                    style={styles.carouselArrow}
                    onPress={() => setHeroIndex((current) =>
                      (current - 1 + heroProducts.length) % heroProducts.length
                    )}
                  >
                    <Text style={styles.carouselArrowText}>‹</Text>
                  </TouchableOpacity>
                  <View style={styles.carouselDots}>
                    {heroProducts.map((product, index) => (
                      <TouchableOpacity
                        key={product._id}
                        onPress={() => setHeroIndex(index)}
                        style={[
                          styles.carouselDot,
                          index === heroIndex && styles.activeCarouselDot,
                        ]}
                      />
                    ))}
                  </View>
                  <TouchableOpacity
                    style={styles.carouselArrow}
                    onPress={() => setHeroIndex((current) =>
                      (current + 1) % heroProducts.length
                    )}
                  >
                    <Text style={styles.carouselArrowText}>›</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : (
            <>
              <Text style={styles.heroEmoji}>🪑</Text>
              <Text style={styles.illustrationTitle}>
                DESIGN YOUR COMFORTABLE WORKSPACE
              </Text>
              <Text style={styles.illustrationDescription}>
                Small changes. Better workdays.
              </Text>
              <View style={styles.illustrationDecor}>
                <Text style={styles.decorEmoji}>💻</Text>
                <Text style={styles.decorEmoji}>🌿</Text>
                <Text style={styles.decorEmoji}>✨</Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* CATEGORIES */}
      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>EXPLORE OUR RANGE</Text>
            <Text style={styles.sectionTitle}>Shop by Category</Text>
          </View>
          <TouchableOpacity onPress={openExplore}>
            <Text style={styles.viewAllText}>View all →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.categoryGrid}>
          {CATEGORIES.map((category) => {
            const selected = selectedCategory === category.name;

            return (
              <TouchableOpacity
                key={category.name}
                style={[
                  styles.categoryCard,
                  selected && styles.categoryCardSelected,
                ]}
                onPress={() => openCategory(category.name)}
                activeOpacity={0.8}
              >
                <Text style={styles.categoryIcon}>{category.icon}</Text>
                <Text style={styles.categoryName}>{category.name}</Text>
                <Text style={styles.categoryArrow}>Explore →</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {selectedCategory !== 'All' && (
          <TouchableOpacity
            style={styles.clearCategoryButton}
            onPress={() => setSelectedCategory('All')}
          >
            <Text style={styles.clearCategoryText}>Show all featured products</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* FEATURED PRODUCTS */}
      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View style={styles.headingTextContainer}>
            <Text style={styles.sectionEyebrow}>OUR PICKS FOR YOUR WORKSPACE</Text>
            <Text style={styles.sectionTitle}>Featured Products</Text>
            <Text style={styles.sectionDescription}>
              Explore products selected for your everyday workspace.
            </Text>
          </View>
          <TouchableOpacity onPress={openExplore}>
            <Text style={styles.viewAllText}>View all →</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#123C3A" />
            <Text style={styles.loadingText}>Loading products...</Text>
          </View>
        ) : error ? (
          <View style={styles.messageCard}>
            <Text style={styles.messageText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={loadProducts}
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : filteredProducts.length === 0 ? (
          <View style={styles.messageCard}>
            <Text style={styles.emptyIcon}>🔎</Text>
            <Text style={styles.emptyTitle}>No featured products found</Text>
            <Text style={styles.messageText}>
              Try another search or explore our complete product collection.
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => {
                setSearch('');
                setSelectedCategory('All');
                openExplore();
              }}
            >
              <Text style={styles.retryButtonText}>Browse All Products</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {filteredProducts.length > 4 && (
              <View style={styles.featuredCarouselControls}>
                <Text style={styles.featuredCount}>
                  Showing {visibleFeaturedProducts.length} of {filteredProducts.length}
                </Text>
                <View style={styles.carouselControlButtons}>
                  <TouchableOpacity
                    style={styles.carouselArrow}
                    onPress={() => setFeaturedIndex((current) =>
                      (current - 1 + filteredProducts.length) % filteredProducts.length
                    )}
                  >
                    <Text style={styles.carouselArrowText}>‹</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.carouselArrow}
                    onPress={() => setFeaturedIndex((current) =>
                      (current + 1) % filteredProducts.length
                    )}
                  >
                    <Text style={styles.carouselArrowText}>›</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            <View style={styles.productGrid}>
              {visibleFeaturedProducts.map((product) => {
                const imageUri = product.image || product.images?.[0];
                const rating = reviewSummaries[product._id];
                return (
                  <View key={product._id} style={styles.productCard}>
                    <TouchableOpacity
                      onPress={() => openProduct(product._id)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.productImageContainer}>
                        {imageUri ? (
                          <Image
                            source={{ uri: imageUri }}
                            style={styles.productImage}
                            resizeMode="contain"
                          />
                        ) : (
                          <View style={styles.productImagePlaceholder}>
                            <Text style={styles.placeholderEmoji}>📦</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.productInfo}>
                        <Text style={styles.productCategory} numberOfLines={1}>
                          {product.category}
                        </Text>
                        <Text style={styles.productName} numberOfLines={2}>
                          {product.name}
                        </Text>
                        {rating && rating.totalReviews > 0 ? (
                          <Text style={styles.productRating}>
                            ★ {rating.averageRating.toFixed(1)} / 5 ({rating.totalReviews})
                          </Text>
                        ) : (
                          <Text style={styles.productRating}>☆ No reviews yet</Text>
                        )}
                        <Text style={styles.productPrice}>
                          ₹{Number(product.price).toLocaleString('en-IN')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <View style={styles.productCardActions}>
                      <TouchableOpacity
                        style={styles.addCartButton}
                        onPress={() => {
                          addToCart(product);
                          Alert.alert('Cart updated', `${product.name} added to your cart.`);
                        }}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.addCartText}>Add to Cart</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.productLink}
                        onPress={() => openProduct(product._id)}
                      >
                        <Text style={styles.productLinkText}>View Product →</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </View>

      {/* WHY ERGOSPACE */}
      <View style={styles.whySection}>
        <Text style={styles.sectionEyebrow}>THE ERGOSPACE DIFFERENCE</Text>
        <Text style={styles.sectionTitle}>Why ErgoSpace?</Text>
        <Text style={styles.sectionDescription}>
          Thoughtful workspace essentials to help make everyday work more
          comfortable and organised.
        </Text>

        <View style={styles.whyGrid}>
          {WHY_ERGOSPACE.map((item) => (
            <View key={item.title} style={styles.whyCard}>
              <Text style={styles.whyIcon}>{item.icon}</Text>
              <Text style={styles.whyTitle}>{item.title}</Text>
              <Text style={styles.whyDescription}>{item.description}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* COMPARE CTA */}
      <View style={styles.compareSection}>
        <Text style={styles.compareEyebrow}>MAKE THE RIGHT CHOICE</Text>
        <Text style={styles.compareTitle}>Find What Works for You</Text>
        <Text style={styles.compareDescription}>
          Compare product features side by side, understand the differences
          and choose the right essentials for your workspace.
        </Text>
        <TouchableOpacity
          style={styles.compareButton}
          onPress={openCompare}
          activeOpacity={0.85}
        >
          <Text style={styles.compareButtonText}>Compare Products →</Text>
        </TouchableOpacity>
      </View>

      {/* ABOUT SECTION */}
      <View style={styles.aboutSection}>
        <Text style={styles.sectionEyebrow}>A BETTER WAY TO WORK</Text>
        <Text style={styles.aboutTitle}>Designed for Better Living</Text>
        <Text style={styles.aboutDescription}>
          ErgoSpace brings together ergonomic workspace accessories that help
          you create a more comfortable, organised and productive environment.
        </Text>
        <TouchableOpacity
          style={styles.aboutButton}
          onPress={() => router.push('/about')}
        >
          <Text style={styles.aboutButtonText}>About ErgoSpace →</Text>
        </TouchableOpacity>
      </View>

      {/* FOOTER */}
      <View style={styles.footer}>
        <Image
          source={require('../../../assets/images/ergospace-logo.webp')}
          style={styles.footerLogo}
          resizeMode="contain"
        />
        <Text style={styles.footerTagline}>Work Better. Feel Better.</Text>

        <View style={styles.footerDivider} />

        <View style={styles.footerColumns}>
          <View style={styles.footerColumn}>
            <Text style={styles.footerHeading}>Explore</Text>
            <TouchableOpacity onPress={() => router.push('/')}>
              <Text style={styles.footerLink}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={openExplore}>
              <Text style={styles.footerLink}>Products</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={openCompare}>
              <Text style={styles.footerLink}>Compare</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footerColumn}>
            <Text style={styles.footerHeading}>Account</Text>
            <TouchableOpacity onPress={() => router.push('/login')}>
              <Text style={styles.footerLink}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/signup')}>
              <Text style={styles.footerLink}>Sign Up</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/orders')}>
              <Text style={styles.footerLink}>My Orders</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={openCart}>
              <Text style={styles.footerLink}>Cart</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footerColumn}>
            <Text style={styles.footerHeading}>Discover</Text>
            <TouchableOpacity onPress={() => router.push('/about')}>
              <Text style={styles.footerLink}>About Us</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={openCompare}>
              <Text style={styles.footerLink}>Product Comparison</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/contact')}>
              <Text style={styles.footerLink}>Contact Us</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/faq')}>
              <Text style={styles.footerLink}>FAQs</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footerDivider} />
        <Text style={styles.copyright}>
          © 2026 ErgoSpace. All rights reserved.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  content: {
    paddingBottom: 24,
  },
  announcementBar: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#123C3A',
    alignItems: 'center',
    gap: 4,
  },
  announcementText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  announcementLink: {
    color: '#F1C18E',
    fontSize: 10,
    fontWeight: '800',
  },
  header: {
    minHeight: 76,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E7EDE9',
  },
  logoContainer: {
    flex: 1,
    height: 48,
    justifyContent: 'center',
  },
  logo: {
    width: 130,
    height: 38,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  headerButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: '#F5FAF9',
  },
  headerButtonText: {
    color: '#123C3A',
    fontSize: 13,
    fontWeight: '600',
  },
  accountMenu: {
    marginHorizontal: 18,
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7EDE9',
    borderRadius: 15,
    overflow: 'hidden',
  },
  accountMenuHeader: {
    paddingHorizontal: 17,
    paddingVertical: 15,
    backgroundColor: '#F5FAF9',
    borderBottomWidth: 1,
    borderBottomColor: '#E7EDE9',
  },
  accountMenuEyebrow: {
    color: '#71817B',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  accountMenuName: {
    color: '#123C3A',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 5,
  },
  accountMenuWelcome: {
    color: '#71817B',
    fontSize: 11,
    marginTop: 4,
  },
  accountMenuLinks: {
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  accountMenuItem: {
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderRadius: 9,
  },
  accountMenuIcon: {
    width: 31,
    fontSize: 16,
  },
  accountMenuLabel: {
    flex: 1,
    color: '#173B3A',
    fontSize: 13,
    fontWeight: '600',
  },
  accountMenuArrow: {
    color: '#71817B',
    fontSize: 20,
  },
  accountMenuDivider: {
    height: 1,
    backgroundColor: '#E7EDE9',
  },
  accountMenuLogout: {
    paddingHorizontal: 17,
    paddingVertical: 14,
  },
  accountMenuLogoutText: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '700',
  },
  accountMenuGuest: {
    padding: 15,
  },
  accountMenuGuestTitle: {
    color: '#123C3A',
    fontSize: 15,
    fontWeight: '800',
  },
  accountMenuPrimary: {
    marginTop: 13,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#123C3A',
    borderRadius: 10,
  },
  accountMenuPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  accountMenuSecondary: {
    marginTop: 8,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCE9E4',
    borderRadius: 10,
  },
  accountMenuSecondaryText: {
    color: '#123C3A',
    fontSize: 13,
    fontWeight: '700',
  },
  accountMenuAbout: {
    paddingVertical: 13,
    alignItems: 'center',
  },
  cartButton: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#123C3A',
    borderRadius: 9,
  },
  cartIcon: {
    fontSize: 14,
  },
  cartButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  cartBadge: {
    position: 'absolute',
    top: -7,
    right: -7,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#D99A55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  searchContainer: {
    marginHorizontal: 18,
    marginTop: 17,
    marginBottom: 15,
    height: 48,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1EAE5',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIcon: {
    color: '#52716C',
    fontSize: 25,
    marginRight: 9,
  },
  searchInput: {
    flex: 1,
    color: '#173B3A',
    fontSize: 14,
  },
  clearSearch: {
    color: '#52716C',
    fontSize: 17,
    padding: 5,
  },
  hero: {
    marginHorizontal: 16,
    padding: 20,
    backgroundColor: '#E7F0EC',
    borderRadius: 20,
    overflow: 'hidden',
  },
  heroContent: {
    width: '100%',
  },
  heroLabel: {
    color: '#2E7770',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  heroTitle: {
    color: '#123C3A',
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '800',
  },
  heroTitleAccent: {
    color: '#2E7770',
  },
  heroDescription: {
    color: '#526A64',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
    maxWidth: 440,
  },
  heroButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 20,
  },
  primaryButton: {
    backgroundColor: '#123C3A',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 9,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#B7CEC4',
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderRadius: 9,
  },
  secondaryButtonText: {
    color: '#123C3A',
    fontSize: 13,
    fontWeight: '700',
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
    marginTop: 20,
  },
  trustText: {
    color: '#45645B',
    fontSize: 10,
    fontWeight: '600',
  },
  heroIllustration: {
    marginTop: 23,
    minHeight: 165,
    backgroundColor: '#D5E5DC',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
  },
  heroEmoji: {
    fontSize: 64,
    marginBottom: 7,
  },
  illustrationTitle: {
    color: '#123C3A',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  illustrationDescription: {
    color: '#52716C',
    fontSize: 12,
    marginTop: 5,
  },
  illustrationDecor: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 11,
  },
  heroSlide: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroProductImage: {
    width: '100%',
    height: 145,
    marginBottom: 10,
  },
  heroProductName: {
    color: '#123C3A',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 6,
  },
  heroSlideControls: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  carouselArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D5E5DC',
  },
  carouselArrowText: {
    color: '#123C3A',
    fontSize: 23,
    lineHeight: 26,
    fontWeight: '700',
  },
  carouselDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  carouselDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#A8C2B6',
  },
  activeCarouselDot: {
    width: 18,
    backgroundColor: '#123C3A',
  },
  decorEmoji: {
    fontSize: 18,
  },
  section: {
    marginTop: 31,
    paddingHorizontal: 18,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 17,
    gap: 8,
  },
  headingTextContainer: {
    flex: 1,
  },
  sectionEyebrow: {
    color: '#2E7770',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  sectionTitle: {
    color: '#123C3A',
    fontSize: 23,
    fontWeight: '800',
  },
  sectionDescription: {
    color: '#687C75',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  viewAllText: {
    color: '#2E7770',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 15,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
  },
  categoryCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 135,
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3ECE7',
    borderRadius: 14,
  },
  categoryCardSelected: {
    borderColor: '#2E7770',
    backgroundColor: '#EAF3EF',
  },
  categoryIcon: {
    fontSize: 28,
    marginBottom: 10,
  },
  categoryName: {
    color: '#173B3A',
    fontSize: 13,
    fontWeight: '800',
  },
  categoryArrow: {
    color: '#2E7770',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 9,
  },
  clearCategoryButton: {
    alignSelf: 'flex-start',
    marginTop: 13,
    paddingVertical: 8,
  },
  clearCategoryText: {
    color: '#2E7770',
    fontSize: 12,
    fontWeight: '700',
  },
  loadingContainer: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#687C75',
    fontSize: 13,
    marginTop: 10,
  },
  messageCard: {
    padding: 22,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    alignItems: 'center',
  },
  messageText: {
    color: '#687C75',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 15,
    paddingHorizontal: 18,
    paddingVertical: 11,
    backgroundColor: '#123C3A',
    borderRadius: 9,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyIcon: {
    fontSize: 30,
    marginBottom: 9,
  },
  emptyTitle: {
    color: '#123C3A',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 7,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  productCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E5ECE8',
    overflow: 'hidden',
  },
  productImageContainer: {
    height: 145,
    backgroundColor: '#F8FAF8',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 9,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productImagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 40,
  },
  productInfo: {
    padding: 12,
  },
  productRating: {
    color: '#9A6A2E',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 7,
  },
  productCardActions: {
    paddingHorizontal: 10,
    paddingBottom: 11,
    gap: 8,
  },
  addCartButton: {
    backgroundColor: '#123C3A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  addCartText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  featuredCarouselControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  featuredCount: {
    color: '#687C75',
    fontSize: 11,
    fontWeight: '600',
  },
  carouselControlButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  productCategory: {
    color: '#2E7770',
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 5,
  },
  productName: {
    minHeight: 38,
    color: '#173B3A',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  productPrice: {
    color: '#123C3A',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 9,
  },
  productLink: {
    marginTop: 11,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: '#E8EFEB',
  },
  productLinkText: {
    color: '#2E7770',
    fontSize: 11,
    fontWeight: '800',
  },
  whySection: {
    marginTop: 34,
    paddingHorizontal: 18,
    paddingVertical: 25,
    backgroundColor: '#EAF2EE',
  },
  whyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
    marginTop: 19,
  },
  whyCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 145,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
  },
  whyIcon: {
    fontSize: 25,
    marginBottom: 10,
  },
  whyTitle: {
    color: '#123C3A',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },
  whyDescription: {
    color: '#687C75',
    fontSize: 11,
    lineHeight: 17,
  },
  compareSection: {
    marginHorizontal: 18,
    marginTop: 30,
    padding: 23,
    backgroundColor: '#123C3A',
    borderRadius: 17,
    alignItems: 'flex-start',
  },
  compareEyebrow: {
    color: '#B8D7CB',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  compareTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    marginTop: 9,
  },
  compareDescription: {
    color: '#D4E5DE',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 9,
  },
  compareButton: {
    marginTop: 17,
    backgroundColor: '#D99A55',
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 9,
  },
  compareButtonText: {
    color: '#173B3A',
    fontSize: 13,
    fontWeight: '800',
  },
  aboutSection: {
    marginTop: 30,
    marginHorizontal: 18,
    padding: 21,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E5ECE8',
  },
  aboutTitle: {
    color: '#123C3A',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  aboutDescription: {
    color: '#687C75',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
  },
  aboutButton: {
    alignSelf: 'flex-start',
    marginTop: 15,
  },
  aboutButtonText: {
    color: '#2E7770',
    fontSize: 13,
    fontWeight: '800',
  },
  footer: {
    marginTop: 32,
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 22,
    backgroundColor: '#123C3A',
  },
  footerLogo: {
    width: 145,
    height: 48,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 7,
  },
  footerTagline: {
    color: '#D4E5DE',
    fontSize: 12,
    marginTop: 8,
  },
  footerDivider: {
    height: 1,
    backgroundColor: '#45645B',
    marginVertical: 19,
  },
  footerColumns: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  footerColumn: {
    flex: 1,
    gap: 11,
  },
  footerHeading: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 3,
  },
  footerLink: {
    color: '#D4E5DE',
    fontSize: 11,
  },
  copyright: {
    color: '#B8CEC4',
    fontSize: 10,
    textAlign: 'center',
  },
});
