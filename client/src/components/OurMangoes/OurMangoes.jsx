import { startTransition, useContext, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Tabs, Tab, TabList, TabPanel } from "react-tabs";
import { Rating } from "@smastrom/react-rating";
import sortBy from "sort-by";
import Swal from "sweetalert2";
import { useLocation } from "react-router-dom";
import api from "../../services/api";
import { AuthContext } from "../../providers/AuthContext";
import "react-tabs/style/react-tabs.css";
import "@smastrom/react-rating/style.css";

const sortMap = {
	topRated: ["-rating", "price"],
	lowPrice: ["price", "-rating"],
	highPrice: ["-price", "-rating"],
	stock: ["-stock", "-rating"],
};

const OurMangoes = () => {
	const { addToCart } = useContext(AuthContext);
	const location = useLocation();
	const [products, setProducts] = useState([]);
	const [categories, setCategories] = useState([]);
	const [recentReviews, setRecentReviews] = useState([]);
	const [filters, setFilters] = useState({ search: "", category: "all", quality: "all", seller: "all", maxPrice: 500 });
	const [sortOption, setSortOption] = useState("topRated");
	const selectedProduct = location.state?.selectedProduct;

	const deferredSearch = useDeferredValue(filters.search);

	useEffect(() => {
		const loadCatalog = async () => {
			try {
				const [productResponse, categoryResponse, reviewResponse] = await Promise.all([api.get("/products"), api.get("/categories"), api.get("/reviews")]);

				setProducts(productResponse.data || []);
				setCategories(categoryResponse.data || []);
				setRecentReviews((reviewResponse.data || []).slice(0, 6));
			} catch {
				setProducts([]);
				setCategories([]);
				setRecentReviews([]);
			}
		};

		loadCatalog();
	}, []);

	const sellers = useMemo(() => [...new Set(products.map((product) => product.sellerName))], [products]);

	const filteredProducts = useMemo(() => {
		const normalizedSearch = deferredSearch.trim().toLowerCase();
		const sortedProducts = products
			.filter((product) => (filters.category === "all" ? true : product.category === filters.category))
			.filter((product) => (filters.quality === "all" ? true : product.qualityGrade === filters.quality))
			.filter((product) => (filters.seller === "all" ? true : product.sellerName === filters.seller))
			.filter((product) => product.price <= Number(filters.maxPrice))
			.filter((product) => {
				if (!normalizedSearch) {
					return true;
				}

				return [product.name, product.variety, product.origin].join(" ").toLowerCase().includes(normalizedSearch);
			})
			.slice()
			.sort(sortBy(...sortMap[sortOption]));

		if (!selectedProduct?._id) {
			return sortedProducts;
		}

		const selectedIndex = sortedProducts.findIndex((product) => product._id === selectedProduct._id);

		if (selectedIndex <= 0) {
			return sortedProducts;
		}

		const [matchedProduct] = sortedProducts.splice(selectedIndex, 1);

		return [matchedProduct, ...sortedProducts];
	}, [deferredSearch, filters.category, filters.maxPrice, filters.quality, filters.seller, products, selectedProduct?._id, sortOption]);

	const updateFilter = (key, value) => {
		startTransition(() => {
			setFilters((previousState) => ({ ...previousState, [key]: value }));
		});
	};

	const handleAddToCart = (product) => {
		addToCart(product);
		Swal.fire({
			icon: "success",
			title: `${product.name} added to cart`,
			timer: 1300,
			showConfirmButton: false,
			background: "#fff9ef",
		});
	};

	return (
		<div className="space-y-10 pb-12">
			<Helmet>
				<title>MangoMart | Marketplace</title>
			</Helmet>

			<section className="hidden rounded-4xl bg-stone-950 px-6 py-10 text-white md:block md:px-10">
				<p className="eyebrow text-amber-300">Buyer panel</p>
				<h1 className="font-serif text-4xl font-bold md:text-6xl">Browse mango varieties with seller, quality, and price filters.</h1>
				<p className="mt-4 max-w-3xl text-base leading-8 text-stone-300">
					This marketplace view is built for buyer discovery: compare grade, origin, and stock depth before moving items into cart and checkout.
				</p>
			</section>

			<section className="grid gap-8 lg:grid-cols-[320px_1fr]">
				<aside className="space-y-5 rounded-[1.75rem] bg-white p-6 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100">
					<div>
						<p className="eyebrow">Filters</p>
						<h2 className="font-serif text-3xl font-bold text-stone-900">Refine the harvest</h2>
					</div>

					<label className="space-y-2 text-sm font-semibold text-stone-700">
						Search
						<input value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Variety, origin, name" />
					</label>

					<label className="space-y-2 text-sm font-semibold text-stone-700">
						Category
						<select value={filters.category} onChange={(event) => updateFilter("category", event.target.value)} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
							<option value="all">All categories</option>
							{categories.map((category) => (
								<option key={category.name} value={category.name}>{category.name}</option>
							))}
						</select>
					</label>

					<label className="space-y-2 text-sm font-semibold text-stone-700">
						Quality grade
						<select value={filters.quality} onChange={(event) => updateFilter("quality", event.target.value)} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
							<option value="all">All grades</option>
							{["A+", "A", "B", "C"].map((grade) => (
								<option key={grade} value={grade}>{grade}</option>
							))}
						</select>
					</label>

					<label className="space-y-2 text-sm font-semibold text-stone-700">
						Seller
						<select value={filters.seller} onChange={(event) => updateFilter("seller", event.target.value)} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
							<option value="all">All sellers</option>
							{sellers.map((seller) => (
								<option key={seller} value={seller}>{seller}</option>
							))}
						</select>
					</label>

					<label className="space-y-2 text-sm font-semibold text-stone-700">
						Max price: ${filters.maxPrice}/kg
						<input type="range" min="10" max="100" value={filters.maxPrice} onChange={(event) => updateFilter("maxPrice", event.target.value)} className="range range-warning" />
					</label>

					<label className="space-y-2 text-sm font-semibold text-stone-700">
						Sort by
						<select value={sortOption} onChange={(event) => setSortOption(event.target.value)} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
							<option value="topRated">Top rated</option>
							<option value="lowPrice">Lowest price</option>
							<option value="highPrice">Highest price</option>
							<option value="stock">Highest stock</option>
						</select>
					</label>
				</aside>

				<div className="space-y-6">
					<div className="flex items-center justify-between rounded-3xl bg-white px-5 py-4 shadow-sm ring-1 ring-orange-100">
						<p className="text-sm font-semibold uppercase tracking-[0.2em] text-stone-500">{filteredProducts.length} mango offers</p>
						<p className="text-sm text-stone-500">Seller performance ranking and seasonal availability details are summarized below.</p>
					</div>

					<div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
						{filteredProducts.map((product) => (
							<article key={product._id} className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100">
								<img src={product.image} alt={product.name} className="h-56 w-full object-cover" />
								<div className="space-y-4 p-5">
									<div className="flex items-start justify-between gap-3">
										<div>
											<p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-500">{product.variety}</p>
											<h3 className="font-serif text-2xl font-bold text-stone-900">{product.name}</h3>
										</div>
										<span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-orange-700">{product.qualityGrade}</span>
									</div>
									<p className="text-sm leading-7 text-stone-600">{product.description}</p>
									<div className="flex items-center justify-between text-sm text-stone-500">
										<span>{product.origin}</span>
										<span>{product.stock} kg in stock</span>
									</div>
									<div className="flex items-center justify-between">
										<Rating style={{ maxWidth: 92 }} value={product.rating} readOnly />
										<span className="text-sm text-stone-500">{product.reviewCount} reviews</span>
									</div>
									<div className="rounded-[1.25rem] bg-orange-50 p-3 text-sm text-stone-600">
										<p className="font-semibold text-stone-900">Seller: {product.sellerName}</p>
										<p>Minimum order: {product.minOrder} kg</p>
									</div>
									<div className="flex items-center justify-between gap-3">
										<div>
											<p className="text-xs uppercase tracking-[0.2em] text-stone-500">Price</p>
											<p className="text-2xl font-bold text-stone-900">${product.price}/kg</p>
										</div>
										<button onClick={() => handleAddToCart(product)} className="rounded-full bg-stone-900 px-5 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:bg-orange-500">
											Add to cart
										</button>
									</div>
								</div>
							</article>
						))}
					</div>
					{filteredProducts.length === 0 && (
						<div className="rounded-3xl bg-white p-6 text-center text-sm text-stone-500 ring-1 ring-orange-100">
							No products found. Add products in dashboard to populate the marketplace.
						</div>
					)}
				</div>
			</section>

			<section className="rounded-4xl bg-white p-6 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100 md:p-8">
				<Tabs>
					<TabList>
						<Tab>Buyer protections</Tab>
						<Tab>Seasonal availability</Tab>
						<Tab>Recent sample reviews</Tab>
					</TabList>

					<TabPanel>
						<div className="grid gap-4 md:grid-cols-3">
							{[
								"JWT-protected routes keep order and dashboard actions authenticated.",
								"Admins verify seller applications before seller inventory goes live.",
								"Checkout flow is prepared for Stripe Elements with an offline-safe fallback path.",
							].map((item) => (
								<div key={item} className="rounded-[1.25rem] bg-orange-50 p-5 text-sm leading-7 text-stone-700">{item}</div>
							))}
						</div>
					</TabPanel>
					<TabPanel>
						<div className="grid gap-4 md:grid-cols-2">
							{categories.map((category) => (
								<div key={category.name} className="rounded-[1.25rem] bg-stone-950 p-5 text-white">
									<p className="text-lg font-bold">{category.name}</p>
									<p className="mt-2 text-sm text-stone-300">{category.season}</p>
									<p className="mt-4 text-xs uppercase tracking-[0.25em] text-amber-300">Quality: {category.qualityGrades.join(", ")}</p>
								</div>
							))}
						</div>
					</TabPanel>
					<TabPanel>
						<div className="grid gap-4 md:grid-cols-2">
							{recentReviews.map((review, index) => (
								<div key={`${review._id || review.productId}-${index}`} className="rounded-[1.25rem] bg-orange-50 p-5">
									<p className="font-bold text-stone-900">{review.productName}</p>
									<div className="my-3"><Rating style={{ maxWidth: 92 }} value={review.rating} readOnly /></div>
									<p className="text-sm leading-7 text-stone-600">{review.comment}</p>
								</div>
							))}
							{recentReviews.length === 0 && (
								<div className="rounded-[1.25rem] bg-orange-50 p-5 text-sm text-stone-600">
									No reviews in database yet.
								</div>
							)}
						</div>
					</TabPanel>
				</Tabs>
			</section>
		</div>
	);
};

export default OurMangoes;
