import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ergoSpaceLogo from '../../../assets/images/ergospace-logo.webp';
import { CircleHelp, Headset, Info, LogOut, Package, ShoppingCart, UserRound } from 'lucide-react-native';
import {
  ActivityIndicator,
  Alert,
  Image,
  PanResponder,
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
  getOffers,
  getProductReviews,
  getCustomerToken,
  getCustomerProfile,
  removeCustomerToken,
  Customer,
  Product,
  Offer,
} from '../../services/api';

const CATEGORIES = [
  { name: 'Laptop Stands', icon: '💻', filter: 'stands' },
  { name: 'Ergonomic Chairs', icon: '🪑', filter: 'chairs' },
  { name: 'Desk Accessories', icon: '🖥️', filter: 'desk' },
  { name: 'Mouse & Wrist Support', icon: '🖱️', filter: 'wrist' },
  { name: 'Monitor Risers', icon: '🖥️', filter: 'monitor' },
];

const HERO_SLIDES = [
  {
    category: 'Laptop Stands',
    image: 'https://images.unsplash.com/photo-1752223638233-4c9545333f89?auto=format&fit=crop&w=1000&q=85',
    benefit: 'Bring your screen closer to eye level and create a more comfortable viewing position.',
    headline: 'A better view. A better workspace.',
  },
  {
    category: 'Ergonomic Chairs',
    image: 'https://images.unsplash.com/photo-1758607010203-d6b7f6ec9262?auto=format&fit=crop&w=1000&q=85',
    benefit: 'Support a comfortable sitting position throughout your workday.',
    headline: 'Make comfort part of your workday.',
  },
  {
    category: 'Desk Accessories',
    image: 'https://images.unsplash.com/photo-1777917845221-f92884c1b61b?auto=format&fit=crop&w=1000&q=85',
    benefit: 'Keep everyday essentials organised and make your desk work better for you.',
    headline: 'A clear desk. A focused mind.',
  },
  {
    category: 'Mouse & Wrist Support',
    image: 'https://images.unsplash.com/photo-1707858023897-a64ca9cc94e9?auto=format&fit=crop&w=1000&q=85',
    benefit: 'Add comfortable support for everyday mouse and keyboard use.',
    headline: 'Give your hands a little more support.',
  },
  {
    category: 'Monitor Risers',
    image: 'https://images.unsplash.com/photo-1638881902145-52476ebb210f?auto=format&fit=crop&w=1000&q=85',
    benefit: 'Raise your monitor to help create a more comfortable screen position.',
    headline: 'Bring your screen to a better height.',
  },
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
  const [adminOfferIndex, setAdminOfferIndex] = useState(0);
  const [adminOffers, setAdminOffers] = useState<Offer[]>([]);
  const [reviewSummaries, setReviewSummaries] = useState<
    Record<string, { averageRating: number; totalReviews: number }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const heroPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -40) {
            setHeroIndex((current) => (current + 1) % HERO_SLIDES.length);
          } else if (gesture.dx > 40) {
            setHeroIndex((current) =>
              (current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
            );
          }
        },
      }),
    []
  );

  const offerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          adminOffers.length > 1 &&
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderRelease: (_, gesture) => {
          if (adminOffers.length <= 1) return;
          if (gesture.dx < -40) {
            setAdminOfferIndex((current) => (current + 1) % adminOffers.length);
          } else if (gesture.dx > 40) {
            setAdminOfferIndex((current) =>
              (current - 1 + adminOffers.length) % adminOffers.length
            );
          }
        },
      }),
    [adminOffers.length]
  );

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
    let active = true;
    getProducts()
      .then((data) => { if (active) setProducts(data); })
      .catch((err) => {
        console.error('Home product loading error:', err);
        if (active) setError('Unable to load products right now. Please try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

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

  const visibleFeaturedProducts = useMemo(() => {
    if (!filteredProducts.length) return [];
    const count = Math.min(4, filteredProducts.length);
    return Array.from(
      { length: count },
      (_, index) => filteredProducts[(featuredIndex + index) % filteredProducts.length]
    );
  }, [filteredProducts, featuredIndex]);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((current) => (current + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    getOffers().then((offers) => {
      if (active) {
        setAdminOffers(offers.filter((offer) => offer.isActive));
        setAdminOfferIndex(0);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (adminOffers.length <= 1) return;

    const timer = setInterval(() => {
      setAdminOfferIndex((current) => (current + 1) % adminOffers.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [adminOffers.length]);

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
      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity
          style={styles.logoContainer}
          onPress={() => {
            setSelectedCategory('All');
            setSearch('');
            setFeaturedIndex(0);
          }}
          activeOpacity={0.8}
        >
          <Image
            source={ergoSpaceLogo}
            alt="ErgoSpace logo"
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.headerTagline}>
            WORK BETTER.{"\n"}FEEL BETTER.
          </Text>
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
                  { icon: UserRound, label: 'My Profile', route: '/account' },
                  { icon: Package, label: 'My Orders', route: '/orders' },
                  { icon: ShoppingCart, label: 'Shopping Cart', route: '/cart' },
                  { icon: Headset, label: 'Customer Support', route: '/contact' },
                  { icon: Info, label: 'About ErgoSpace', route: '/about' },
                  { icon: CircleHelp, label: 'FAQs', route: '/faq' },
                ] as const).map((item) => (
                  <TouchableOpacity
                    key={item.label}
                    style={styles.accountMenuItem}
                    onPress={() => navigateFromAccountMenu(item.route)}
                    activeOpacity={0.75}
                  >
                    <item.icon size={18} color="#2E7770" strokeWidth={1.8} />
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
                <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><LogOut size={17} color="#B42318" strokeWidth={1.9} /><Text style={styles.accountMenuLogoutText}>Sign Out</Text></View>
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
          onChangeText={(value) => {
            setSearch(value);
            setFeaturedIndex(0);
          }}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => { setSearch(''); setFeaturedIndex(0); } }>
            <Text style={styles.clearSearch}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* INTEGRATED HERO SLIDER */}
      <View style={styles.hero} {...heroPanResponder.panHandlers}>
        {(() => {
          const slide = HERO_SLIDES[heroIndex % HERO_SLIDES.length];
          return (
            <>
              <Image
                source={{ uri: slide.image }}
                alt={slide.headline}
                style={styles.heroBackground}
                resizeMode="cover"
              />
              <View style={styles.heroTint} />

              <TouchableOpacity
                style={styles.heroSlide}
                onPress={() => openCategory(slide.category)}
                activeOpacity={0.9}
                accessibilityLabel={`Explore ${slide.category}`}
              >
                <Text style={styles.heroSlideEyebrow}>
                  YOUR ERGONOMIC PARTNER
                </Text>
                <Text style={styles.heroSlideHeading}>
                  {slide.headline}
                </Text>
                <Text style={styles.heroSlideBenefit}>
                  {slide.benefit}
                </Text>
                <View style={styles.heroSlideCategoryPill}>
                  <Text style={styles.heroSlideCategoryText}>
                    {slide.category}  →
                  </Text>
                </View>
                <Text style={styles.heroSlideHint}>
                  Tap to explore this category
                </Text>
              </TouchableOpacity>
            </>
          );
        })()}

        <View style={styles.heroSlideControls}>
          <View style={styles.carouselDots}>
            {HERO_SLIDES.map((slide, index) => (
              <TouchableOpacity
                key={slide.category}
                onPress={() => setHeroIndex(index)}
                style={[
                  styles.carouselDot,
                  index === heroIndex && styles.activeCarouselDot,
                ]}
                accessibilityLabel={`Show ${slide.category} slide`}
              />
            ))}
          </View>
        </View>
      </View>

      {/* ADMIN-MANAGED OFFERS */}
      {adminOffers.length > 0 && (
        <View style={styles.adminOfferSection}>
          {(() => {
            const offer = adminOffers[adminOfferIndex % adminOffers.length];
            const discountLabel =
              offer.discountType === 'percentage'
                ? `${offer.discountValue}% OFF`
                : `₹${offer.discountValue} OFF`;

            return (
              <View
                style={styles.adminOfferCard}
                {...offerPanResponder.panHandlers}
              >
                {offer.imageUrl ? (
                  <Image
                    source={{ uri: offer.imageUrl }}
                    alt={`${offer.title} offer`}
                    style={styles.adminOfferBackground}
                    resizeMode="cover"
                  />
                ) : null}
                <View style={styles.adminOfferTint} />

                <View style={styles.adminOfferLayout}>
                  <View style={styles.adminOfferContent}>
                    <View style={styles.adminOfferDiscountPill}>
                      <Text style={styles.adminOfferDiscount}>{discountLabel}</Text>
                    </View>
                    <Text style={styles.adminOfferTitle}>{offer.title}</Text>
                    {!!offer.description && (
                      <Text style={styles.adminOfferDescription}>{offer.description}</Text>
                    )}
                  </View>
                  <TouchableOpacity style={styles.adminOfferCta} onPress={openExplore} activeOpacity={0.85}>
                    <Text style={styles.adminOfferCtaText}>{offer.ctaText || 'Shop Now'}  →</Text>
                  </TouchableOpacity>
                </View>

                {adminOffers.length > 1 && (
                  <View style={styles.adminOfferControls}>
                    <View style={styles.adminOfferDots}>
                      {adminOffers.map((item, index) => (
                        <TouchableOpacity
                          key={item._id}
                          onPress={() => setAdminOfferIndex(index)}
                          style={[
                            styles.adminOfferDot,
                            index === adminOfferIndex % adminOffers.length &&
                              styles.adminOfferDotActive,
                          ]}
                          accessibilityLabel={`Show offer ${index + 1}`}
                        />
                      ))}
                    </View>
                  </View>
                )}
              </View>
            );
          })()}
        </View>
      )}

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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryGrid}
        >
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
                <Text style={styles.categoryName}>{category.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selectedCategory !== 'All' && (
          <TouchableOpacity
            style={styles.clearCategoryButton}
            onPress={() => { setSelectedCategory('All'); setFeaturedIndex(0); }}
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
                setFeaturedIndex(0);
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
                            alt={product.name}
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
          source={ergoSpaceLogo}
          alt=""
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
    minWidth: 0,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
  },
  logo: {
    width: 105,
    height: 34,
  },
  headerTagline: {
    flexShrink: 1,
    color: '#123C3A',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '600',
    letterSpacing: 0.35,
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
  offerSection: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 8,
  },
  offerCard: {
    minHeight: 218,
    padding: 16,
    paddingBottom: 48,
    borderRadius: 22,
    backgroundColor: '#123C3A',
    borderWidth: 1,
    borderColor: '#2E7770',
    flexDirection: 'row',
    overflow: 'hidden',
    position: 'relative',
  },
  offerCopy: {
    flex: 1.1,
    justifyContent: 'center',
    paddingRight: 8,
  },
  offerEyebrow: {
    color: '#F3BD7D',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  offerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '800',
  },
  offerDescription: {
    color: '#D5E5DC',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 7,
  },
  offerProductName: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    marginTop: 10,
  },
  offerPrice: {
    color: '#F3BD7D',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 4,
  },
  offerButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#D99A55',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    marginTop: 11,
  },
  offerButtonText: {
    color: '#123C3A',
    fontSize: 11,
    fontWeight: '800',
  },
  offerImageArea: {
    flex: 0.9,
    minWidth: 105,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 5,
    marginLeft: 4,
  },
  offerImage: {
    width: '100%',
    height: 145,
  },
  offerControls: {
    position: 'absolute',
    left: 15,
    right: 15,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  offerArrow: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerArrowText: {
    color: '#123C3A',
    fontSize: 21,
    lineHeight: 24,
    fontWeight: '700',
  },
  offerDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  offerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#6F9990',
  },
  offerDotActive: {
    width: 19,
    backgroundColor: '#D99A55',
  },
  adminOfferSection: {
    marginTop: 14,
    paddingHorizontal: 16,
  },
  adminOfferCard: {
    minHeight: 166,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#123C3A',
    borderWidth: 1,
    borderColor: '#2E7770',
    justifyContent: 'center',
  },
  adminOfferBackground: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    opacity: 0.42,
  },
  adminOfferTint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(18, 60, 58, 0.78)',
  },
  adminOfferLayout: {
    minHeight: 164,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 23,
    gap: 8,
  },
  adminOfferContent: {
    flex: 1,
    minWidth: 0,
    maxWidth: '64%',
  },
  adminOfferDiscountPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#2E7770',
    borderRadius: 22,
    paddingHorizontal: 13,
    paddingVertical: 5,
    marginBottom: 6,
  },
  adminOfferDiscount: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '900',
  },
  adminOfferTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  adminOfferDescription: {
    color: '#E0ECE6',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 3,
  },
  adminOfferCta: {
    alignSelf: 'center',
    backgroundColor: '#D99A55',
    borderRadius: 22,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  adminOfferCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  adminOfferControls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminOfferDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adminOfferDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#6F9990',
  },
  adminOfferDotActive: {
    width: 19,
    backgroundColor: '#D99A55',
  },
  hero: {
    marginHorizontal: 16,
    minHeight: 315,
    padding: 16,
    paddingBottom: 13,
    backgroundColor: '#123C3A',
    borderRadius: 22,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  heroBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    opacity: 0.48,
  },
  heroTint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(18, 60, 58, 0.58)',
  },
  heroSlideEyebrow: {
    color: '#F3BD7D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginBottom: 15,
  },
  heroSlideHeading: {
    color: '#FFFFFF',
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    maxWidth: 290,
  },
  heroSlideBenefit: {
    color: '#F0F6F2',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 13,
    maxWidth: 290,
  },
  heroSlideCategoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#D99A55',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 20,
    marginTop: 20,
  },
  heroSlideCategoryText: {
    color: '#123C3A',
    fontSize: 12,
    fontWeight: '800',
  },
  heroSlideHint: {
    color: '#E0ECE6',
    fontSize: 10,
    marginTop: 11,
  },
  heroContent: {
    flex: 0.9,
    minWidth: 0,
    justifyContent: 'center',
  },
  heroLabel: {
    color: '#F3BD7D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    lineHeight: 28,
    fontWeight: '800',
  },
  heroTitleAccent: {
    color: '#F3BD7D',
  },
  heroDescription: {
    color: '#D5E5DC',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 9,
  },
  heroButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 20,
  },
  primaryButton: {
    backgroundColor: '#D99A55',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 9,
  },
  primaryButtonText: {
    color: '#123C3A',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#D5E5DC',
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderRadius: 9,
  },
  secondaryButtonText: {
    color: '#FFFFFF',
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
    color: '#D5E5DC',
    fontSize: 10,
    fontWeight: '600',
  },
  heroIllustration: {
    flex: 1.1,
    minWidth: 0,
    minHeight: 245,
    backgroundColor: 'transparent',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  heroEmoji: {
    fontSize: 64,
    marginBottom: 7,
  },
  illustrationTitle: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  illustrationDescription: {
    color: '#D5E5DC',
    fontSize: 12,
    marginTop: 5,
  },
  illustrationDecor: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 11,
  },
  heroSlide: {
    flex: 1,
    width: '100%',
    minHeight: 235,
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 5,
    paddingVertical: 16,
  },
  heroProductImage: {
    width: '100%',
    height: 180,
    marginBottom: 7,
  },
  heroProductName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 6,
  },
  heroSlideControls: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 9,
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
    backgroundColor: '#6F9990',
  },
  activeCarouselDot: {
    width: 18,
    backgroundColor: '#D99A55',
  },
  decorEmoji: {
    fontSize: 18,
  },
  section: {
    marginTop: 26,
    paddingHorizontal: 18,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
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
    alignItems: 'stretch',
    gap: 9,
    paddingRight: 18,
  },
  categoryCard: {
    width: 125,
    minHeight: 76,
    padding: 12,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3ECE7',
    borderRadius: 12,
  },
  categoryCardSelected: {
    borderColor: '#2E7770',
    backgroundColor: '#EAF3EF',
  },
  categoryName: {
    color: '#173B3A',
    fontSize: 13,
    fontWeight: '800',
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
