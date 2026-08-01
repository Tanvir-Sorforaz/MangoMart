import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { Parallax } from "react-parallax";
import { Carousel } from "react-responsive-carousel";
import { Rating } from "@smastrom/react-rating";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { FaArrowRightLong } from "react-icons/fa6";
import api from "../../services/api";
import { LOCAL_KEYS, readLocalCollection } from "../../services/localStore";
import SkeletonCard from "../SharedComponents/SkeletonCard";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import "swiper/css";
import "swiper/css/pagination";
import "@smastrom/react-rating/style.css";

const Home = () => {
	const navigate = useNavigate();
	const [featuredProducts, setFeaturedProducts] = useState([]);
	const [categories, setCategories] = useState([]);
	const [testimonials, setTestimonials] = useState([]);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		const loadHomeData = async () => {
			setIsLoading(true);
			try {
				const [featuredResponse, categoryResponse, testimonialResponse] = await Promise.all([
					api.get("/products/featured"),
					api.get("/categories"),
					api.get("/testimonials"),
				]);

				setFeaturedProducts(featuredResponse.data || []);
				setCategories(categoryResponse.data || []);
				setTestimonials(testimonialResponse.data || []);
			} catch {
				setFeaturedProducts([]);
				setCategories(readLocalCollection(LOCAL_KEYS.categories, []));
				setTestimonials([]);
			} finally {
				setIsLoading(false);
			}
		};

		loadHomeData();
	}, []);

	const platformStats = [
		{ label: "Verified sellers", value: "48+" },
		{ label: "Fresh varieties", value: "16" },
		{ label: "Orders tracked", value: "3.2k" },
		{ label: "Average buyer rating", value: "4.8/5" },
	];

	return (
		<div className="space-y-20 pb-12">
			<Helmet>
				<title>MangoMart | Direct Mango Marketplace</title>
			</Helmet>

			<Parallax
				blur={{ min: -8, max: 8 }}
				bgImage="https://images.unsplash.com/photo-1471943038886-87c772c31367?auto=format&fit=crop&w=1600&q=80"
				strength={220}
			>
				<section className="overflow-hidden rounded-2xl border border-white/30 bg-stone-950/55 px-4 py-8 text-white shadow-xl backdrop-blur-sm md:px-8 md:py-12 lg:px-10 lg:py-14">
					<div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
						<div className="space-y-3">
							<p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em]">
								Role-based Marketplace
							</p>

							<h1 className="max-w-3xl font-serif text-2xl font-bold leading-tight sm:text-3xl md:text-4xl lg:text-5xl">
								Buy Premium Mangoes Directly from Trusted Orchards
							</h1>

							<p className="max-w-xl text-sm leading-6 text-stone-100/90 md:text-base">
								Buy fresh mangoes directly from verified sellers with transparent pricing and quality assurance.
							</p>

							<div className="flex flex-wrap gap-2 pt-1">
								<Link
									to="/shop"
									className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-orange-600"
								>
									Browse
									<FaArrowRightLong size={12} />
								</Link>

								<Link
									to="/dashBoard"
									className="inline-flex items-center gap-2 rounded-full border border-white/40 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-white/10"
								>
									Dashboard
								</Link>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-2">
							{platformStats.map((stat) => (
								<div
									key={stat.label}
									className="rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur-md"
								>
									<p className="text-lg font-bold text-amber-300">
										{stat.value}
									</p>
									<p className="mt-1 text-[10px] uppercase tracking-wide text-white/70">
										{stat.label}
									</p>
								</div>
							))}
						</div>
					</div>
				</section>
			</Parallax>

			<section className="space-y-6">
				<div className="flex items-end justify-between gap-4">
					<div>
						<p className="eyebrow">Featured harvest</p>
						<h2 className="section-title">Top-rated mangoes</h2>
					</div>
					<Link to="/shop" className="text-sm font-bold uppercase tracking-[0.25em] text-orange-600">See all varieties</Link>
				</div>

				{isLoading ? (
					<Swiper modules={[Autoplay, Pagination]} slidesPerView={1.1} spaceBetween={20} autoplay={{ delay: 2600 }} pagination={{ clickable: true }} breakpoints={{ 768: { slidesPerView: 2 }, 1200: { slidesPerView: 3 } }}>
						{[1, 2, 3].map((item) => (
							<SwiperSlide key={item}>
								<div className="h-full">
									<SkeletonCard compact />
								</div>
							</SwiperSlide>
						))}
					</Swiper>
				) : (
					<>
						<Swiper modules={[Autoplay, Pagination]} slidesPerView={1.1} spaceBetween={20} autoplay={{ delay: 2600 }} pagination={{ clickable: true }} breakpoints={{ 768: { slidesPerView: 2 }, 1200: { slidesPerView: 3 } }}>
							{featuredProducts.map((product) => (
								<SwiperSlide key={product._id}>
									<article
										onClick={() => navigate("/shop", { state: { selectedProduct: product } })}
										role="button"
										tabIndex={0}
										onKeyDown={(event) => {
											if (event.key === "Enter" || event.key === " ") {
												event.preventDefault();
												navigate("/shop", { state: { selectedProduct: product } });
											}
										}}
										className="h-full cursor-pointer rounded-[2rem] bg-white p-5 shadow-[0_24px_60px_rgba(122,77,12,0.12)] ring-1 ring-orange-100 transition hover:-translate-y-1 hover:shadow-[0_28px_70px_rgba(122,77,12,0.16)] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
									>
										<img src={product.image} alt={product.name} className="h-64 w-full rounded-[1.5rem] object-cover" />
										<div className="mt-5 space-y-3">
											<div className="flex items-start justify-between gap-4">
												<div>
													<p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-500">{product.category}</p>
													<h3 className="font-serif text-2xl font-bold text-stone-900">{product.name}</h3>
												</div>
												<span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-white">{product.qualityGrade}</span>
											</div>
											<p className="text-sm leading-7 text-stone-600">{product.description}</p>
											<div className="flex items-center justify-between">
												<Rating style={{ maxWidth: 96 }} value={product.rating} readOnly />
												<p className="text-sm text-stone-500">{product.reviewCount} reviews</p>
											</div>
											<div className="flex items-center justify-between border-t border-stone-100 pt-3">
												<p className="text-sm text-stone-500">Seller: {product.sellerName}</p>
												<p className="text-xl font-bold text-stone-900">৳{product.price}/kg</p>
											</div>
										</div>
									</article>
								</SwiperSlide>
							))}
						</Swiper>
						{featuredProducts.length === 0 && (
							<div className="rounded-[1.5rem] bg-white p-6 text-center text-sm text-stone-500 ring-1 ring-orange-100">
								No featured products yet. Add real products from your dashboard.
							</div>
						)}
					</>
				)}
			</section>

			<section className="grid gap-6 lg:grid-cols-3">
				{[
					{
						title: "Admin control",
						text: "Approve or reject seller accounts, block risky users, monitor sales flow, and maintain category-grade consistency.",
					},
					{
						title: "Seller operations",
						text: "List mangoes, adjust pricing and stock, mark fulfillment progress, and review sales history from one role-specific panel.",
					},
					{
						title: "Buyer confidence",
						text: "Filter by price, quality, and seller reputation, then move through cart, checkout, tracking, and reviews without leaving the platform.",
					},
				].map((item) => (
					<article key={item.title} className="rounded-[1.75rem] bg-[linear-gradient(180deg,_#fff,_#fff4df)] p-7 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100">
						<p className="eyebrow">Platform feature</p>
						<h3 className="mt-4 font-serif text-3xl font-bold text-stone-900">{item.title}</h3>
						<p className="mt-4 text-sm leading-7 text-stone-600">{item.text}</p>
					</article>
				))}
			</section>

			<section className="grid gap-8 rounded-[2rem] bg-stone-950 px-6 py-10 text-white md:px-10 lg:grid-cols-[0.9fr_1.1fr]">
				<div>
					<p className="eyebrow text-amber-300">Seasonal availability</p>
					<h2 className="section-title text-white">Category windows and quality grades stay visible before buyers commit.</h2>
				</div>
				<div className="grid gap-4 sm:grid-cols-2">
					{isLoading ? (
						[1, 2].map((item) => (
							<div key={item} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
								<div className="h-4 w-24 animate-pulse rounded bg-white/20" />
								<div className="mt-3 h-3 w-32 animate-pulse rounded bg-white/10" />
								<div className="mt-4 h-3 w-full animate-pulse rounded bg-white/10" />
							</div>
						))
					) : (
						categories.map((category) => (
							<div key={category.name} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
								<p className="text-lg font-bold">{category.name}</p>
								<p className="mt-2 text-sm text-stone-300">Season: {category.season}</p>
								<p className="mt-3 text-xs uppercase tracking-[0.25em] text-amber-300">Grades: {category.qualityGrades.join(" / ")}</p>
							</div>
						))
					)}
				</div>
			</section>

			<section className="rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100 md:p-10">
				<div className="mb-6">
					<p className="eyebrow">Marketplace proof</p>
					<h2 className="section-title">What each side of the platform needs from the system</h2>
				</div>
				{isLoading ? (
					<div className="space-y-4 rounded-[1.5rem] bg-orange-50 p-6">
						<div className="h-6 w-3/4 animate-pulse rounded bg-orange-200" />
						<div className="h-6 w-2/3 animate-pulse rounded bg-orange-200" />
						<div className="h-4 w-24 animate-pulse rounded bg-orange-100" />
					</div>
				) : testimonials.length > 0 ? (
					<Carousel showArrows infiniteLoop showStatus={false} showThumbs={false} autoPlay interval={3800}>
						{testimonials.map((testimonial) => (
							<div key={testimonial.name} className="mx-auto max-w-3xl px-4 py-10 text-left">
								<p className="font-serif text-3xl font-bold leading-tight text-stone-900 md:text-4xl">"{testimonial.quote}"</p>
								<p className="mt-6 text-sm font-bold uppercase tracking-[0.25em] text-orange-600">{testimonial.name}</p>
								<p className="mt-2 text-sm text-stone-500">{testimonial.role}</p>
							</div>
						))}
					</Carousel>
				) : (
					<div className="rounded-[1.5rem] bg-orange-50 p-6 text-sm text-stone-600">
						No testimonials in database yet. Add entries to the testimonials collection.
					</div>
				)}
			</section>
		</div>
	);
};

export default Home;
