/**
 * Quản lý Danh sách theo dõi (Wishlist / Watchlist) phía frontend
 * - Khách chưa đăng nhập: lưu localStorage ('guest_wishlist')
 * - Người dùng đã đăng nhập: lưu trên server (/api/wishlist) & tự đồng bộ từ localStorage khi đăng nhập
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { wishlistApi } from '../api/engagement';

const GUEST_KEY = 'guest_wishlist';
const WishlistContext = createContext(null);

const readGuestWishlist = () => {
    try {
        return JSON.parse(localStorage.getItem(GUEST_KEY)) || [];
    } catch {
        return [];
    }
};

export function WishlistProvider({ children }) {
    const { user, loading: authLoading } = useAuth();
    const [items, setItems] = useState([]);

    const saveGuest = (next) => {
        localStorage.setItem(GUEST_KEY, JSON.stringify(next));
        setItems(next);
    };

    const refreshWishlist = useCallback(async () => {
        if (!user) {
            setItems(readGuestWishlist());
            return;
        }
        const res = await wishlistApi.list();
        setItems(res.data.items || []);
    }, [user]);

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            setItems(readGuestWishlist());
            return;
        }
        const guest = readGuestWishlist();
        const req = guest.length
            ? wishlistApi.sync(guest.map((p) => p._id)).then((res) => {
                  localStorage.removeItem(GUEST_KEY);
                  return res;
              })
            : wishlistApi.list();

        req.then((res) => setItems(res.data.items || [])).catch(() => setItems([]));
    }, [user, authLoading]);

    const idSet = useMemo(() => new Set(items.map((p) => String(p._id))), [items]);

    const hasItem = useCallback((productId) => idSet.has(String(productId)), [idSet]);

    const toggleItem = useCallback(
        async (product) => {
            if (!product?._id) return false;
            const liked = idSet.has(String(product._id));
            if (user) {
                const res = liked ? await wishlistApi.remove(product._id) : await wishlistApi.add(product._id);
                setItems(res.data.items || []);
                return !liked;
            }
            const current = readGuestWishlist();
            if (liked) {
                saveGuest(current.filter((p) => String(p._id) !== String(product._id)));
                return false;
            }
            const compact = {
                _id: product._id,
                title: product.title,
                price: product.price,
                images: product.images || [],
                stock: product.stock ?? 0,
                avgRating: product.avgRating || 0,
                numReviews: product.numReviews || 0,
                categoryId: product.categoryId,
                isAuction: !!product.isAuction,
                currentBid: product.currentBid,
                auctionEndTime: product.auctionEndTime,
            };
            saveGuest([compact, ...current]);
            return true;
        },
        [idSet, user]
    );

    const removeItem = useCallback(
        async (productId) => {
            if (user) {
                const res = await wishlistApi.remove(productId);
                setItems(res.data.items || []);
                return;
            }
            saveGuest(readGuestWishlist().filter((p) => String(p._id) !== String(productId)));
        },
        [user]
    );

    const value = useMemo(
        () => ({ items, count: items.length, hasItem, toggleItem, removeItem, refreshWishlist }),
        [items, hasItem, toggleItem, removeItem, refreshWishlist]
    );

    return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
