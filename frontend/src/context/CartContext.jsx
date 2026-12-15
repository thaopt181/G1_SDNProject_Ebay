/**
 * THÀNH VIÊN 3 - HOÀNG MINH | Quản lý giỏ hàng phía frontend (FR16 - FR20)
 *
 * 2 chế độ:
 *  - CHƯA đăng nhập: giỏ hàng lưu ở localStorage (key 'guest_cart') - "Cart local"
 *  - ĐÃ đăng nhập  : giỏ hàng lưu trên server (/api/cart)             - "Cart server"
 *
 * FR20 - Đồng bộ: ngay khi user đăng nhập, nếu localStorage có hàng -> gọi POST /api/cart/sync
 *        để gộp vào giỏ server, rồi xoá giỏ local.
 *
 * Component dùng: const { cart, addItem, updateItem, removeItem, clearCart } = useCart();
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { cartApi } from '../api/cart';

const GUEST_KEY = 'guest_cart';
const EMPTY_CART = { items: [], subtotal: 0, totalQuantity: 0, hasIssues: false };

const CartContext = createContext(null);

const readGuestItems = () => {
    try {
        return JSON.parse(localStorage.getItem(GUEST_KEY)) || [];
    } catch {
        return [];
    }
};

// Chuyển giỏ local sang cùng định dạng với giỏ server để trang Giỏ hàng hiển thị chung 1 kiểu
const toCartShape = (items) => {
    const mapped = items.map((i) => {
        const overStock = i.stock !== undefined && i.quantity > i.stock;
        return {
            ...i,
            _id: i.productId, // giỏ local dùng productId làm id dòng
            lineTotal: Math.round(i.price * i.quantity * 100) / 100,
            available: !overStock,
            issue: overStock ? `Chỉ còn ${i.stock} sản phẩm trong kho` : null,
        };
    });
    return {
        items: mapped,
        subtotal: Math.round(mapped.filter((i) => i.available).reduce((s, i) => s + i.lineTotal, 0) * 100) / 100,
        totalQuantity: mapped.reduce((s, i) => s + i.quantity, 0),
        hasIssues: mapped.some((i) => !i.available),
    };
};

export function CartProvider({ children }) {
    const { user, loading: authLoading } = useAuth();
    const [cart, setCart] = useState(EMPTY_CART);
    const [syncWarnings, setSyncWarnings] = useState([]);

    const saveGuestItems = (items) => {
        localStorage.setItem(GUEST_KEY, JSON.stringify(items));
        setCart(toCartShape(items));
    };

    // Mỗi khi trạng thái đăng nhập thay đổi -> nạp giỏ tương ứng (+ đồng bộ nếu vừa đăng nhập)
    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            setCart(toCartShape(readGuestItems()));
            return;
        }
        const guestItems = readGuestItems();
        const request = guestItems.length
            ? cartApi.sync(guestItems.map(({ productId, quantity }) => ({ productId, quantity }))).then((res) => {
                  localStorage.removeItem(GUEST_KEY); // FR20: đồng bộ xong thì xoá giỏ local
                  setSyncWarnings(res.warnings || []);
                  return res;
              })
            : cartApi.get();
        request.then((res) => setCart(res.data)).catch(() => setCart(EMPTY_CART));
    }, [user, authLoading]);

    const refreshCart = useCallback(async () => {
        if (!user) return setCart(toCartShape(readGuestItems()));
        const res = await cartApi.get();
        setCart(res.data);
        return undefined;
    }, [user]);

    // FR16 - product: object sản phẩm (cần _id, title, price, images, stock)
    const addItem = useCallback(
        async (product, quantity = 1) => {
            if (user) {
                const res = await cartApi.add(product._id, quantity);
                setCart(res.data);
                return res.message;
            }
            const items = readGuestItems();
            const existing = items.find((i) => i.productId === product._id);
            const newQty = (existing ? existing.quantity : 0) + quantity;
            if (product.stock !== undefined && newQty > product.stock) {
                throw new Error(`Chỉ còn ${product.stock} sản phẩm trong kho`);
            }
            if (existing) existing.quantity = newQty;
            else {
                items.push({ productId: product._id, quantity, title: product.title, price: product.price, image: product.images?.[0] || '', stock: product.stock });
            }
            saveGuestItems(items);
            return 'Đã thêm vào giỏ hàng';
        },
        [user]
    );

    // FR17
    const updateItem = useCallback(
        async (itemId, quantity) => {
            if (user) {
                const res = await cartApi.update(itemId, quantity);
                setCart(res.data);
                return;
            }
            const items = readGuestItems();
            const item = items.find((i) => i.productId === itemId);
            if (!item) return;
            if (item.stock !== undefined && quantity > item.stock) throw new Error(`Chỉ còn ${item.stock} sản phẩm trong kho`);
            item.quantity = quantity;
            saveGuestItems(items);
        },
        [user]
    );

    // FR18
    const removeItem = useCallback(
        async (itemId) => {
            if (user) {
                const res = await cartApi.remove(itemId);
                setCart(res.data);
                return;
            }
            saveGuestItems(readGuestItems().filter((i) => i.productId !== itemId));
        },
        [user]
    );

    const clearCart = useCallback(async () => {
        if (user) {
            const res = await cartApi.clear();
            setCart(res.data);
            return;
        }
        saveGuestItems([]);
    }, [user]);

    const value = useMemo(
        () => ({ cart, addItem, updateItem, removeItem, clearCart, refreshCart, syncWarnings, clearSyncWarnings: () => setSyncWarnings([]) }),
        [cart, addItem, updateItem, removeItem, clearCart, refreshCart, syncWarnings]
    );

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
