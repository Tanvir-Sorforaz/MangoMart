import { useContext, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { AuthContext } from "../../providers/AuthContext";
import api from "../../services/api";
import { LOCAL_KEYS, readLocalCollection, writeLocalCollection } from "../../services/localStore";

const AddItems = () => {
  const { profile, user, syncProfile } = useContext(AuthContext);
  const productForm = useForm();
  const sellerForm = useForm();
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await api.get('/categories');
        setCategories(response.data || []);
      } catch {
        const localCategories = readLocalCollection(LOCAL_KEYS.categories, []);
        setCategories(localCategories);
      }
    };

    loadCategories();
  }, []);

  const handleProductSubmit = async (formData) => {
    try {
      await api.post('/products', formData);
      Swal.fire({ icon: 'success', title: 'Product submitted', text: 'Your mango listing is now in the review pipeline.' });
      productForm.reset();
      return;
    } catch {
      const localProducts = readLocalCollection(LOCAL_KEYS.products, []);
      localProducts.push({
        ...formData,
        _id: `local-product-${Date.now()}`,
        sellerEmail: profile?.email,
        sellerName: profile?.name,
        approved: profile?.role === 'admin',
        rating: 0,
        reviewCount: 0,
      });
      writeLocalCollection(LOCAL_KEYS.products, localProducts);
      Swal.fire({ icon: 'success', title: 'Product saved locally', text: 'The listing was stored as an offline fallback.' });
      productForm.reset();
    }
  };

  const handleSellerApply = async (formData) => {
    try {
      await api.post('/users/apply-seller', formData);
      await syncProfile(user);
      Swal.fire({ icon: 'success', title: 'Application sent', text: 'Your seller verification request is pending admin review.' });
      sellerForm.reset();
      return;
    } catch {
      const localUsers = readLocalCollection(LOCAL_KEYS.users, []);
      const existingIndex = localUsers.findIndex((item) => item.email === profile?.email);
      const nextUser = {
        ...profile,
        role: 'buyer',
        sellerVerification: 'pending',
        storeName: formData.storeName,
        orchardLocation: formData.orchardLocation,
        farmCapacity: formData.farmCapacity,
      };

      if (existingIndex >= 0) {
        localUsers[existingIndex] = nextUser;
      } else {
        localUsers.push({ ...nextUser, _id: `local-user-${Date.now()}` });
      }

      writeLocalCollection(LOCAL_KEYS.users, localUsers);
      await syncProfile(user);
      Swal.fire({ icon: 'success', title: 'Application saved locally', text: 'Offline fallback recorded your seller verification request.' });
      sellerForm.reset();
    }
  };

  if (profile?.role === 'buyer') {
    return (
      <div className="space-y-6">
        <div>
          <p className="eyebrow">Seller onboarding</p>
          <h1 className="section-title">Apply for seller verification</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-600">Admin review checks orchard location, harvest capacity, and platform trust signals before enabling seller tools.</p>
        </div>

        <div className="rounded-[1.5rem] bg-orange-50 p-5 text-sm text-stone-700">
          Current verification status: <span className="font-bold uppercase text-orange-700">{profile?.sellerVerification || 'not-requested'}</span>
        </div>

        <form onSubmit={sellerForm.handleSubmit(handleSellerApply)} className="grid gap-5 rounded-[1.75rem] bg-white p-8 shadow-sm ring-1 ring-orange-100 md:grid-cols-2">
          <label className="space-y-2 text-sm font-semibold text-stone-700">
            Store name
            <input {...sellerForm.register('storeName', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Orchard brand" />
          </label>
          <label className="space-y-2 text-sm font-semibold text-stone-700">
            Orchard location
            <input {...sellerForm.register('orchardLocation', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Region and district" />
          </label>
          <label className="space-y-2 text-sm font-semibold text-stone-700 md:col-span-2">
            Seasonal capacity
            <input {...sellerForm.register('farmCapacity', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Example: 1.5 tons per week" />
          </label>
          <button type="submit" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:bg-orange-500 md:col-span-2 md:justify-self-start">
            Submit seller application
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Inventory intake</p>
        <h1 className="section-title">Add or stage a mango product</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-600">Sellers add listings for review. Admin-created listings are approved immediately.</p>
      </div>

      <form onSubmit={productForm.handleSubmit(handleProductSubmit)} className="grid gap-5 rounded-[1.75rem] bg-white p-8 shadow-sm ring-1 ring-orange-100 md:grid-cols-2">
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Product name
          <input {...productForm.register('name', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Golden Himsagar" />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Variety
          <input {...productForm.register('variety', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Himsagar" />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Category
          <select {...productForm.register('category', { required: true })} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.name} value={category.name}>{category.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Quality grade
          <select {...productForm.register('qualityGrade', { required: true })} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
            {['A+', 'A', 'B', 'C'].map((grade) => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Price per kg
          <input type="number" step="0.01" {...productForm.register('price', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="18" />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Stock
          <input type="number" {...productForm.register('stock', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="60" />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Minimum order
          <input type="number" {...productForm.register('minOrder', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="2" />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700">
          Season
          <input {...productForm.register('season', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="May-Jun" />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700 md:col-span-2">
          Image URL
          <input {...productForm.register('image', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="https://..." />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700 md:col-span-2">
          Description
          <textarea {...productForm.register('description', { required: true })} rows="5" className="textarea textarea-bordered w-full rounded-[1.25rem] border-stone-200 bg-white" placeholder="Describe flavor, texture, and buyer fit." />
        </label>
        <label className="space-y-2 text-sm font-semibold text-stone-700 md:col-span-2">
          Origin
          <input {...productForm.register('origin', { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Rajshahi" />
        </label>
        {profile?.role === 'admin' && (
          <label className="flex items-center gap-3 text-sm font-semibold text-stone-700 md:col-span-2">
            <input type="checkbox" {...productForm.register('featured')} className="checkbox checkbox-warning" />
            Mark as featured on the marketplace home page
          </label>
        )}
        <button type="submit" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:bg-orange-500 md:col-span-2 md:justify-self-start">
          Save mango product
        </button>
      </form>
    </div>
  );
};

export default AddItems;