import { useRouter } from 'expo-router';
import {
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCart } from '../context/CartContext';

export default function CartScreen() {
  const router = useRouter();

  const {
    cartItems,
    removeFromCart,
    increaseQuantity,
    decreaseQuantity,
    cartTotal,
  } = useCart();

  const totalItems = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const shippingCharge = cartTotal >= 2000 || cartTotal === 0 ? 0 : 100;
  const grandTotal = cartTotal + shippingCharge;
  const amountForFreeShipping = Math.max(0, 2000 - cartTotal);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>← Continue Shopping</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Shopping Cart</Text>

        {cartItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🛒</Text>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptyText}>
              Add products to your cart to see them here.
            </Text>

            <TouchableOpacity
              style={styles.shopButton}
              onPress={() => router.replace('/')}
            >
              <Text style={styles.shopButtonText}>Explore Products</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {cartItems.map((item) => (
              <View key={item.product._id} style={styles.cartCard}>
                {item.product.image ? (
                  <Image
                    alt={item.product.name}
                    source={{ uri: item.product.image }}
                    style={styles.productImage}
                  />
                ) : (
                  <View style={styles.placeholder}>
                    <Text style={{ fontSize: 35 }}>🪑</Text>
                  </View>
                )}

                <View style={styles.productInfo}>
                  <Text style={styles.category}>
                    {item.product.category}
                  </Text>

                  <Text style={styles.productName}>
                    {item.product.name}
                  </Text>

                  <Text style={styles.price}>
                    ₹{item.product.price.toLocaleString('en-IN')}
                  </Text>

                  <Text style={styles.itemTotal}>
                    Item Total: ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                  </Text>

                  <View style={styles.quantityRow}>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() =>
                        decreaseQuantity(item.product._id)
                      }
                    >
                      <Text style={styles.quantityText}>−</Text>
                    </TouchableOpacity>

                    <Text style={styles.quantity}>
                      {item.quantity}
                    </Text>

                    <TouchableOpacity
                      style={[
                        styles.quantityButton,
                        item.quantity >= 99 && styles.disabledQuantityButton,
                      ]}
                      disabled={item.quantity >= 99}
                      onPress={() =>
                        increaseQuantity(item.product._id)
                      }
                    >
                      <Text style={styles.quantityText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={() =>
                      removeFromCart(item.product._id)
                    }
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>Order Summary</Text>

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Items</Text>
                <Text style={styles.totalPrice}>{totalItems}</Text>
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Subtotal</Text>
                <Text style={styles.totalPrice}>
                  ₹{cartTotal.toLocaleString('en-IN')}
                </Text>
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Shipping</Text>
                <Text style={styles.totalPrice}>
                  {shippingCharge === 0 ? 'FREE' : `₹${shippingCharge}`}
                </Text>
              </View>

              {cartTotal > 0 && cartTotal < 2000 && (
                <Text style={styles.shippingHint}>
                  Add ₹{amountForFreeShipping.toLocaleString('en-IN')} more for free shipping.
                </Text>
              )}

              {cartTotal >= 2000 && (
                <Text style={styles.freeShippingHint}>
                  ✓ You have unlocked free shipping!
                </Text>
              )}

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalPrice}>
                  ₹{grandTotal.toLocaleString('en-IN')}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={() => router.push('/checkout')}
              >
                <Text style={styles.checkoutText}>Proceed to Checkout</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5FAF9',
  },
  backButton: {
    padding: 18,
  },
  backText: {
    color: '#2E7770',
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#123C3A',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 30,
    marginTop: 50,
  },
  emptyIcon: {
    fontSize: 55,
  },
  emptyTitle: {
    fontSize: 21,
    fontWeight: '700',
    marginTop: 15,
    color: '#123C3A',
  },
  emptyText: {
    color: '#65736B',
    marginTop: 8,
    textAlign: 'center',
  },
  shopButton: {
    backgroundColor: '#2E7770',
    padding: 15,
    borderRadius: 10,
    marginTop: 22,
  },
  shopButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  cartCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 15,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7EDE9',
    alignItems: 'flex-start',
  },
  productImage: {
    width: 105,
    height: 110,
    borderRadius: 10,
    backgroundColor: '#F5FAF9',
    resizeMode: 'contain',
  },
  placeholder: {
    width: 105,
    height: 110,
    backgroundColor: '#E7EDE9',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  productInfo: {
    flex: 1,
    marginLeft: 14,
  },
  category: {
    color: '#D99A55',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 5,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#123C3A',
  },
  price: {
    fontSize: 17,
    fontWeight: '800',
    color: '#2E7770',
    marginTop: 7,
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#52645C',
    marginTop: 5,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  quantityButton: {
    width: 36,
    height: 36,
    backgroundColor: '#E7EDE9',
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledQuantityButton: {
    opacity: 0.4,
  },
  quantityText: {
    fontSize: 20,
    color: '#2E7770',
    fontWeight: '700',
  },
  quantity: {
    marginHorizontal: 15,
    fontWeight: '700',
    fontSize: 15,
    color: '#123C3A',
  },
  removeText: {
    color: '#D04444',
    fontWeight: '600',
    fontSize: 13,
    paddingVertical: 5,
  },
  summary: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 20,
    borderRadius: 14,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#123C3A',
    marginBottom: 18,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
  },
  totalLabel: {
    fontSize: 17,
    color: '#52645C',
  },
  shippingHint: {
    color: '#9A6B2F',
    fontSize: 12,
    marginTop: 10,
    marginBottom: 10,
  },
  freeShippingHint: {
    color: '#24665E',
    fontSize: 12,
    marginTop: 10,
    marginBottom: 10,
    fontWeight: '600',
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2E7770',
  },
  checkoutButton: {
    backgroundColor: '#2E7770',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 22,
  },
  checkoutText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});