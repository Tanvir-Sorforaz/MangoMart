export const LOCAL_KEYS = {
  products: "mangomart-products-local",
  orders: "mangomart-orders-local",
  categories: "mangomart-categories-local",
  users: "mangomart-users-local",
  reviews: "mangomart-reviews-local",
};

export const readLocalCollection = (key, fallbackValue = []) => {
  try {
    const storedValue = localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : fallbackValue;
  } catch {
    return fallbackValue;
  }
};

export const writeLocalCollection = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};