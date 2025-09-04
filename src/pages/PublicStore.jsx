
import React, { useState, useEffect } from 'react';
import { OnlineStore } from '@/api/entities/OnlineStore';
import { Item } from '@/api/entities';
import { OnlineOrder } from '@/api/entities/OnlineOrder';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { ShoppingCart, Plus, Minus, Phone, Mail, MapPin, Clock, Package } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const ProductCard = ({ item, onAddToCart }) => (
    <Card className="neu-card hover:shadow-lg transition-all duration-200">
        <CardContent className="p-4">
            <div className="aspect-square bg-gray-100 rounded-lg mb-3 flex items-center justify-center">
                <Package className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="font-semibold text-neu-text-primary mb-1">{item.item_name}</h3>
            <p className="text-sm text-neu-text-secondary mb-3 line-clamp-2">{item.description}</p>
            <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-neu-text-primary">
                    KES {item.unit_price.toLocaleString()}
                </span>
                <Button onClick={() => onAddToCart(item)} size="sm" className="neu-button-interactive">
                    <Plus className="w-4 h-4 mr-1" />
                    Add
                </Button>
            </div>
        </CardContent>
    </Card>
);

const CartItem = ({ item, quantity, onUpdateQuantity, onRemove }) => (
    <div className="flex items-center justify-between p-3 neu-inset rounded-lg">
        <div className="flex-1">
            <h4 className="font-medium text-neu-text-primary">{item.item_name}</h4>
            <p className="text-sm text-neu-text-secondary">KES {item.unit_price.toLocaleString()} each</p>
        </div>
        <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => onUpdateQuantity(item.id, quantity - 1)} disabled={quantity <= 1}>
                    <Minus className="w-3 h-3" />
                </Button>
                <span className="w-8 text-center">{quantity}</span>
                <Button size="sm" variant="outline" onClick={() => onUpdateQuantity(item.id, quantity + 1)}>
                    <Plus className="w-3 h-3" />
                </Button>
            </div>
            <Button size="sm" variant="destructive" onClick={() => onRemove(item.id)}>
                Remove
            </Button>
        </div>
    </div>
);

const CheckoutForm = ({ cart, total, onSubmit, isSubmitting }) => {
    const [customerData, setCustomerData] = useState({
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        delivery_address: '',
        delivery_notes: '',
        payment_method: 'mpesa'
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(customerData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <Label htmlFor="customer_name">Full Name *</Label>
                <Input 
                    id="customer_name" 
                    required 
                    value={customerData.customer_name}
                    onChange={e => setCustomerData({...customerData, customer_name: e.target.value})}
                />
            </div>
            <div>
                <Label htmlFor="customer_phone">Phone Number *</Label>
                <Input 
                    id="customer_phone" 
                    required 
                    value={customerData.customer_phone}
                    onChange={e => setCustomerData({...customerData, customer_phone: e.target.value})}
                />
            </div>
            <div>
                <Label htmlFor="customer_email">Email</Label>
                <Input 
                    id="customer_email" 
                    type="email"
                    value={customerData.customer_email}
                    onChange={e => setCustomerData({...customerData, customer_email: e.target.value})}
                />
            </div>
            <div>
                <Label htmlFor="delivery_address">Delivery Address *</Label>
                <Textarea 
                    id="delivery_address" 
                    required
                    value={customerData.delivery_address}
                    onChange={e => setCustomerData({...customerData, delivery_address: e.target.value})}
                />
            </div>
            <div>
                <Label htmlFor="delivery_notes">Delivery Notes</Label>
                <Textarea 
                    id="delivery_notes"
                    value={customerData.delivery_notes}
                    onChange={e => setCustomerData({...customerData, delivery_notes: e.target.value})}
                />
            </div>
            <div>
                <Label>Payment Method</Label>
                <select 
                    className="w-full p-2 neu-inset rounded-lg"
                    value={customerData.payment_method}
                    onChange={e => setCustomerData({...customerData, payment_method: e.target.value})}
                >
                    <option value="mpesa">M-Pesa</option>
                    <option value="cash_on_delivery">Cash on Delivery</option>
                </select>
            </div>
            
            <div className="neu-card p-4">
                <h3 className="font-bold text-lg mb-2">Order Summary</h3>
                {cart.map(({ item, quantity }) => (
                    <div key={item.id} className="flex justify-between text-sm mb-1">
                        <span>{item.item_name} × {quantity}</span>
                        <span>KES {(item.unit_price * quantity).toLocaleString()}</span>
                    </div>
                ))}
                <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between font-bold">
                        <span>Total</span>
                        <span>KES {total.toLocaleString()}</span>
                    </div>
                </div>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full neu-button-interactive">
                {isSubmitting ? 'Placing Order...' : 'Place Order'}
            </Button>
        </form>
    );
};

export default function PublicStorePage() {
    const [store, setStore] = useState(null);
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showCart, setShowCart] = useState(false);
    const [showCheckout, setShowCheckout] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadStoreData();
    }, []);

    const loadStoreData = async () => {
        setIsLoading(true);
        try {
            // In a real implementation, you'd get the store slug from the URL
            // For demo purposes, we'll load the first active store
            const stores = await OnlineStore.filter({ is_active: true });
            if (stores.length > 0) {
                const storeData = stores[0];
                setStore(storeData);
                
                // Load featured products
                if (storeData.featured_products && storeData.featured_products.length > 0) {
                    const items = await Item.filter({ id: { $in: storeData.featured_products } });
                    setProducts(items);
                }
            }
        } catch (error) {
            console.error("Error loading store:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const addToCart = (item) => {
        setCart(prev => {
            const existing = prev.find(cartItem => cartItem.item.id === item.id);
            if (existing) {
                return prev.map(cartItem =>
                    cartItem.item.id === item.id
                        ? { ...cartItem, quantity: cartItem.quantity + 1 }
                        : cartItem
                );
            }
            return [...prev, { item, quantity: 1 }];
        });
        toast({ title: "Added to Cart", description: `${item.item_name} added to your cart.` });
    };

    const updateCartQuantity = (itemId, newQuantity) => {
        if (newQuantity <= 0) {
            removeFromCart(itemId);
            return;
        }
        setCart(prev => prev.map(cartItem =>
            cartItem.item.id === itemId
                ? { ...cartItem, quantity: newQuantity }
                : cartItem
        ));
    };

    const removeFromCart = (itemId) => {
        setCart(prev => prev.filter(cartItem => cartItem.item.id !== itemId));
    };

    const calculateTotal = () => {
        return cart.reduce((total, { item, quantity }) => total + (item.unit_price * quantity), 0);
    };

    const handleCheckout = async (customerData) => {
        setIsSubmitting(true);
        try {
            const orderNumber = `ORD-${Date.now()}`;
            const lineItems = cart.map(({ item, quantity }) => ({
                item_id: item.id,
                item_name: item.item_name,
                quantity,
                unit_price: item.unit_price,
                total: item.unit_price * quantity
            }));

            const order = await OnlineOrder.create({
                store_id: store.id,
                order_number: orderNumber,
                ...customerData,
                line_items: lineItems,
                subtotal: calculateTotal(),
                total_amount: calculateTotal(),
            });

            toast({ 
                title: "Order Placed!", 
                description: `Your order ${orderNumber} has been received. We'll contact you shortly.` 
            });
            
            setCart([]);
            setShowCheckout(false);
            setShowCart(false);
        } catch (error) {
            console.error("Error placing order:", error);
            toast({ 
                title: "Order Failed", 
                description: "Could not place your order. Please try again.", 
                variant: "destructive" 
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center">Loading store...</div>;
    }

    if (!store) {
        return <div className="min-h-screen flex items-center justify-center">Store not found.</div>;
    }

    const cartTotal = calculateTotal();
    const cartItemCount = cart.reduce((total, { quantity }) => total + quantity, 0);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-sm sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">{store.store_name}</h1>
                            <p className="text-sm text-gray-600">{store.description}</p>
                        </div>
                        
                        <Dialog open={showCart} onOpenChange={setShowCart}>
                            <DialogTrigger asChild>
                                <Button variant="outline" className="relative">
                                    <ShoppingCart className="w-4 h-4 mr-2" />
                                    Cart
                                    {cartItemCount > 0 && (
                                        <Badge className="absolute -top-2 -right-2 px-2 py-1 text-xs">
                                            {cartItemCount}
                                        </Badge>
                                    )}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Your Cart ({cartItemCount} items)</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-3 max-h-96 overflow-y-auto">
                                    {cart.length > 0 ? (
                                        cart.map(({ item, quantity }) => (
                                            <CartItem
                                                key={item.id}
                                                item={item}
                                                quantity={quantity}
                                                onUpdateQuantity={updateCartQuantity}
                                                onRemove={removeFromCart}
                                            />
                                        ))
                                    ) : (
                                        <p className="text-center text-gray-500 py-8">Your cart is empty</p>
                                    )}
                                </div>
                                
                                {cart.length > 0 && (
                                    <div className="border-t pt-4">
                                        <div className="flex justify-between text-lg font-bold mb-4">
                                            <span>Total: KES {cartTotal.toLocaleString()}</span>
                                        </div>
                                        <Button 
                                            onClick={() => setShowCheckout(true)} 
                                            className="w-full"
                                        >
                                            Proceed to Checkout
                                        </Button>
                                    </div>
                                )}
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
            </header>

            {/* Store Info */}
            <section className="bg-white border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <div className="grid md:grid-cols-3 gap-4 text-sm">
                        {store.contact_phone && (
                            <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-gray-500" />
                                <span>{store.contact_phone}</span>
                            </div>
                        )}
                        {store.contact_email && (
                            <div className="flex items-center gap-2">
                                <Mail className="w-4 h-4 text-gray-500" />
                                <span>{store.contact_email}</span>
                            </div>
                        )}
                        {store.business_hours && (
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-gray-500" />
                                <span>{store.business_hours}</span>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Products */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Our Products</h2>
                
                {products.length > 0 ? (
                    <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {products.map(product => (
                            <ProductCard
                                key={product.id}
                                item={product}
                                onAddToCart={addToCart}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <p className="text-gray-500">No products available at the moment.</p>
                    </div>
                )}
            </main>

            {/* Checkout Modal */}
            <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Checkout</DialogTitle>
                    </DialogHeader>
                    <CheckoutForm
                        cart={cart}
                        total={cartTotal}
                        onSubmit={handleCheckout}
                        isSubmitting={isSubmitting}
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}
