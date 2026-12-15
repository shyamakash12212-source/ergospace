import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  cancelCustomerOrder,
  getCustomerOrders,
  requestCustomerReturn,
} from '../services/api';

interface OrderItem {
  name?: string;
  image?: string;
  quantity: number;
  price?: number;
}

interface OrderRequestInfo {
  requested?: boolean;
  reason?: string;
  requestedAt?: string;
  status?: string;
  adminNote?: string;
}

interface RefundInfo {
  status?: string;
  amount?: number;
  transactionReference?: string;
  completedAt?: string;
}

interface Order {
  _id: string;
  totalAmount: number;
  status: string;
  createdAt?: string;
  customer?: {
    name?: string;
    phone?: string;
    address?: string;
  };
  items?: OrderItem[];
  cancellation?: OrderRequestInfo;
  returnRequest?: OrderRequestInfo;
  refund?: RefundInfo;
}

type ActiveAction = {
  orderId: string;
  type: 'cancel' | 'return';
} | null;

const TRACKING_STEPS = [
  'Order Received',
  'Packed',
  'Shipped',
  'Delivered',
];

const formatPrice = (amount: number) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

function OrderTimeline({ status }: { status: string }) {
  const currentStep =
    status === 'Pending' ? 0 :
    status === 'Confirmed' || status === 'Packed' ? 1 :
    status === 'Shipped' ? 2 :
    status === 'Delivered' ? 3 : -1;

  if (status === 'Cancelled') {
    return (
      <View style={styles.cancelledBox}>
        <Text style={styles.cancelledTitle}>Order Cancelled</Text>
        <Text style={styles.cancelledText}>
          This order has been cancelled.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.timeline}>
      {TRACKING_STEPS.map((step, index) => {
        const completed = currentStep >= index;
        const isLast = index === TRACKING_STEPS.length - 1;

        return (
          <View key={step} style={styles.timelineRow}>
            <View style={styles.timelineIndicator}>
              <View
                style={[
                  styles.timelineDot,
                  completed && styles.completedDot,
                ]}
              >
                {completed && (
                  <Text style={styles.checkMark}>✓</Text>
                )}
              </View>

              {!isLast && (
                <View
                  style={[
                    styles.timelineLine,
                    currentStep > index && styles.completedLine,
                  ]}
                />
              )}
            </View>

            <Text
              style={[
                styles.timelineLabel,
                completed && styles.completedLabel,
              ]}
            >
              {step}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function OrdersScreen() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [actionReason, setActionReason] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getCustomerOrders();
      setOrders(data.orders || []);
    } catch (error) {
      Alert.alert(
        'Orders',
        error instanceof Error ? error.message : 'Could not load orders.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders]),
  );

  function openAction(orderId: string, type: 'cancel' | 'return') {
    setActionReason('');
    setActiveAction({ orderId, type });
  }

  async function submitAction() {
    if (!activeAction) return;

    const reason = actionReason.trim();

    if (reason.length < 3 || reason.length > 500) {
      Alert.alert(
        'Reason required',
        'Please enter a reason between 3 and 500 characters.',
      );
      return;
    }

    const { orderId, type } = activeAction;

    try {
      setBusyOrderId(orderId);

      if (type === 'cancel') {
        const result = await cancelCustomerOrder(orderId, reason);
        Alert.alert(
          'Order Cancelled',
          result.message || 'Your order has been cancelled successfully.',
        );
      } else {
        const result = await requestCustomerReturn(orderId, reason);
        Alert.alert(
          'Return Requested',
          result.message || 'Your return request has been submitted.',
        );
      }

      setActiveAction(null);
      setActionReason('');
      await loadOrders();
    } catch (error) {
      Alert.alert(
        type === 'cancel' ? 'Cancellation Failed' : 'Return Request Failed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setBusyOrderId(null);
    }
  }

  function renderOrder({ item }: { item: Order }) {
    const subtotal = Number(item.totalAmount || 0);

    // The backend does not save shipping separately.
    // This estimate follows the website's current checkout rule.
    const estimatedShipping =
      subtotal >= 2000 || subtotal === 0 ? 0 : 100;

    const estimatedTotal = subtotal + estimatedShipping;

    const canCancel =
      ['Pending', 'Confirmed'].includes(item.status) &&
      !item.cancellation?.requested;

    const canReturn =
      item.status === 'Delivered' &&
      !item.returnRequest?.requested;

    const isActionOpen = activeAction?.orderId === item._id;
    const isBusy = busyOrderId === item._id;

    return (
      <View style={styles.card}>
        <View style={styles.orderHeader}>
          <View style={styles.orderHeaderText}>
            <Text style={styles.orderId}>
              Order ID: {item._id.slice(-8).toUpperCase()}
            </Text>

            {item.createdAt && (
              <Text style={styles.date}>
                Ordered: {new Date(item.createdAt).toLocaleDateString('en-IN')}
              </Text>
            )}
          </View>

          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>

        <Text style={styles.amount}>{formatPrice(estimatedTotal)}</Text>
        <Text style={styles.amountCaption}>Estimated order total</Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Order Tracking</Text>
        <OrderTimeline status={item.status} />

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Ordered Products</Text>

        {item.items?.map((product, index) => (
          <View key={`${item._id}-${index}`} style={styles.productRow}>
            {product.image ? (
              <Image
                source={{ uri: product.image }}
                style={styles.productImage}
                resizeMode="contain"
                alt={product.name || 'Ordered product'}
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.placeholderText}>ES</Text>
              </View>
            )}

            <View style={styles.productDetails}>
              <Text style={styles.product}>
                {product.name || 'Product'}
              </Text>
              <Text style={styles.quantity}>
                Quantity: {product.quantity}
              </Text>
            </View>

            {product.price !== undefined && (
              <Text style={styles.productPrice}>
                {formatPrice(product.price * product.quantity)}
              </Text>
            )}
          </View>
        ))}

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Price Details</Text>

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Product subtotal</Text>
          <Text style={styles.priceValue}>{formatPrice(subtotal)}</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Estimated shipping</Text>
          <Text style={styles.priceValue}>
            {estimatedShipping === 0 ? 'FREE' : formatPrice(estimatedShipping)}
          </Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.totalLabel}>Estimated total</Text>
          <Text style={styles.totalValue}>{formatPrice(estimatedTotal)}</Text>
        </View>

        <Text style={styles.disclaimer}>
          Shipping is estimated using the current website rule. The original
          shipping charge is not stored in the order record.
        </Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Delivery Details</Text>

        <Text style={styles.detailText}>
          Name: {item.customer?.name || 'Not available'}
        </Text>
        <Text style={styles.detailText}>
          Phone: {item.customer?.phone || 'Not available'}
        </Text>
        <Text style={styles.detailText}>
          Address: {item.customer?.address || 'Not available'}
        </Text>

        {item.cancellation?.requested && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Cancellation Details</Text>
            <Text style={styles.detailText}>
              Status: {item.cancellation.status || 'Requested'}
            </Text>
            <Text style={styles.detailText}>
              Reason: {item.cancellation.reason || 'Not provided'}
            </Text>
            {!!item.cancellation.adminNote && (
              <Text style={styles.adminNote}>
                Admin note: {item.cancellation.adminNote}
              </Text>
            )}
          </>
        )}

        {item.returnRequest?.requested && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Return Request</Text>
            <Text style={styles.detailText}>
              Status: {item.returnRequest.status || 'Requested'}
            </Text>
            <Text style={styles.detailText}>
              Reason: {item.returnRequest.reason || 'Not provided'}
            </Text>
            {!!item.returnRequest.adminNote && (
              <Text style={styles.adminNote}>
                Admin note: {item.returnRequest.adminNote}
              </Text>
            )}
          </>
        )}

        {item.refund?.status &&
          item.refund.status !== 'Not Applicable' && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>Refund Information</Text>
              <Text style={styles.detailText}>
                Status: {item.refund.status}
              </Text>
              <Text style={styles.detailText}>
                Amount: {formatPrice(item.refund.amount ?? subtotal)}
              </Text>

              {!!item.refund.transactionReference && (
                <Text style={styles.detailText}>
                  Transaction reference: {item.refund.transactionReference}
                </Text>
              )}

              {!!item.refund.completedAt && (
                <Text style={styles.detailText}>
                  Completed: {new Date(item.refund.completedAt).toLocaleDateString('en-IN')}
                </Text>
              )}
            </>
          )}

        {(canCancel || canReturn) && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Order Actions</Text>

            {canCancel && (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => openAction(item._id, 'cancel')}
                disabled={!!busyOrderId}
              >
                <Text style={styles.cancelButtonText}>Cancel Order</Text>
              </TouchableOpacity>
            )}

            {canReturn && (
              <TouchableOpacity
                style={styles.returnButton}
                onPress={() => openAction(item._id, 'return')}
                disabled={!!busyOrderId}
              >
                <Text style={styles.returnButtonText}>Request Return</Text>
              </TouchableOpacity>
            )}

            {isActionOpen && (
              <View style={styles.actionForm}>
                <Text style={styles.actionTitle}>
                  {activeAction?.type === 'cancel'
                    ? 'Why do you want to cancel?'
                    : 'Why do you want to return this order?'}
                </Text>

                <TextInput
                  style={styles.reasonInput}
                  value={actionReason}
                  onChangeText={setActionReason}
                  placeholder="Enter your reason (3–500 characters)"
                  placeholderTextColor="#89958F"
                  multiline
                  maxLength={500}
                  textAlignVertical="top"
                />

                <Text style={styles.characterCount}>
                  {actionReason.length}/500
                </Text>

                <View style={styles.formButtons}>
                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={submitAction}
                    disabled={isBusy}
                  >
                    {isBusy ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.submitButtonText}>
                        Submit Request
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dismissButton}
                    onPress={() => {
                      setActiveAction(null);
                      setActionReason('');
                    }}
                    disabled={isBusy}
                  >
                    <Text style={styles.dismissButtonText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Orders</Text>

        <TouchableOpacity onPress={loadOrders} disabled={loading}>
          <Text style={styles.refresh}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2E7770"
          style={styles.loader}
        />
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No Orders Yet</Text>

          <Text style={styles.emptyText}>
            Your orders will appear here after checkout.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.buttonText}>Explore Products</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          renderItem={renderOrder}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5FAF9',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#123C3A',
  },
  refresh: {
    color: '#2E7770',
    fontWeight: '700',
    fontSize: 14,
  },
  loader: {
    marginTop: 40,
  },
  list: {
    paddingBottom: 25,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E7EDE9',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  orderHeaderText: {
    flex: 1,
  },
  orderId: {
    fontSize: 13,
    color: '#687873',
    fontWeight: '600',
  },
  amount: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#2E7770',
    marginTop: 12,
  },
  amountCaption: {
    fontSize: 12,
    color: '#7A8983',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E7F2EE',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  statusText: {
    color: '#17665B',
    fontSize: 12,
    fontWeight: '700',
  },
  date: {
    fontSize: 12,
    color: '#7A8983',
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: '#E7EDE9',
    marginVertical: 18,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#123C3A',
    marginBottom: 14,
  },
  timeline: {
    paddingLeft: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 48,
  },
  timelineIndicator: {
    width: 30,
    alignItems: 'center',
  },
  timelineDot: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#C9D5D1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedDot: {
    backgroundColor: '#2E7770',
    borderColor: '#2E7770',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  timelineLine: {
    width: 2,
    height: 25,
    backgroundColor: '#DCE5E1',
  },
  completedLine: {
    backgroundColor: '#2E7770',
  },
  timelineLabel: {
    fontSize: 14,
    color: '#929C97',
    marginLeft: 12,
    paddingTop: 3,
  },
  completedLabel: {
    color: '#123C3A',
    fontWeight: '700',
  },
  cancelledBox: {
    backgroundColor: '#FDECEC',
    padding: 14,
    borderRadius: 10,
  },
  cancelledTitle: {
    color: '#B42318',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cancelledText: {
    color: '#8B3434',
    marginTop: 5,
    fontSize: 13,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    gap: 10,
  },
  productImage: {
    width: 58,
    height: 58,
    borderRadius: 9,
    backgroundColor: '#F5FAF9',
  },
  imagePlaceholder: {
    width: 58,
    height: 58,
    borderRadius: 9,
    backgroundColor: '#E7EDE9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#2E7770',
    fontWeight: 'bold',
  },
  productDetails: {
    flex: 1,
  },
  product: {
    fontSize: 14,
    color: '#263B36',
    fontWeight: '600',
  },
  quantity: {
    fontSize: 12,
    color: '#7A8983',
    marginTop: 5,
  },
  productPrice: {
    fontSize: 13,
    color: '#123C3A',
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  priceLabel: {
    color: '#687873',
    fontSize: 14,
  },
  priceValue: {
    color: '#263B36',
    fontSize: 14,
    fontWeight: '600',
  },
  totalLabel: {
    color: '#123C3A',
    fontSize: 15,
    fontWeight: 'bold',
  },
  totalValue: {
    color: '#2E7770',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disclaimer: {
    color: '#89958F',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  detailText: {
    color: '#52645D',
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 5,
  },
  adminNote: {
    color: '#17665B',
    backgroundColor: '#EAF4F0',
    padding: 10,
    borderRadius: 8,
    fontSize: 13,
    marginTop: 8,
  },
  cancelButton: {
    backgroundColor: '#FFF0EF',
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
    marginBottom: 10,
  },
  cancelButtonText: {
    color: '#B42318',
    fontWeight: '700',
  },
  returnButton: {
    backgroundColor: '#EAF4F0',
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
  },
  returnButtonText: {
    color: '#17665B',
    fontWeight: '700',
  },
  actionForm: {
    backgroundColor: '#F5FAF9',
    padding: 13,
    borderRadius: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#DCE8E2',
  },
  actionTitle: {
    fontSize: 14,
    color: '#123C3A',
    fontWeight: '700',
    marginBottom: 10,
  },
  reasonInput: {
    minHeight: 95,
    borderWidth: 1,
    borderColor: '#CFDCD5',
    borderRadius: 8,
    padding: 11,
    backgroundColor: '#FFFFFF',
    color: '#263B36',
    fontSize: 14,
  },
  characterCount: {
    color: '#89958F',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 5,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#2E7770',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  dismissButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#E7EDE9',
    justifyContent: 'center',
  },
  dismissButtonText: {
    color: '#36534A',
    fontWeight: '600',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#123C3A',
  },
  emptyText: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#2E7770',
    padding: 14,
    borderRadius: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
