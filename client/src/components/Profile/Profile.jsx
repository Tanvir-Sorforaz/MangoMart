import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../../providers/AuthContext";
import api from "../../services/api";
import Swal from 'sweetalert2';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

const normalizePaymentStatus = (status) => (status === 'paid' ? 'cash on delivery' : (status || 'pending'));

const Profile = () => {
  const {
    user,
    profile,
    loading,
    logOut,
    updateUserDetails,
    changePassword,
  } = useContext(AuthContext);

  const [name, setName] = useState(profile?.name || "");
  const [email, setEmail] = useState(profile?.email || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [orders, setOrders] = useState([]);
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setName(profile?.name || "");
    setEmail(profile?.email || "");
    setPhone(profile?.phone || "");
  }, [profile]);

  useEffect(() => {
    const loadOrders = async () => {
      if (!profile?.email) return;

      try {
        const response = await api.get("/orders/my");
        setOrders(response.data || []);
      } catch {
        setOrders([]);
      }
    };

    loadOrders();
  }, [profile?.email]);




  const handleProfileSave = async (event) => {
    event.preventDefault();
    setStatusMessage("");

    const confirm = await Swal.fire({
      title: 'Save changes?',
      text: 'Are you sure you want to save the updated profile details?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, save',
    });

    if (!confirm.isConfirmed) return;

    try {
      await updateUserDetails(name, phone);
      setStatusMessage("Profile saved successfully.");
      Swal.fire({ title: 'Saved', text: 'Profile saved successfully.', icon: 'success' });
    } catch (error) {
      setStatusMessage(error.message || "Unable to save profile.");
      Swal.fire({ title: 'Error', text: error?.message || 'Unable to save profile.', icon: 'error' });
    }
  };





  const handlePasswordSave = async (event) => {
    event.preventDefault();
    setStatusMessage("");

    if (password.length < 6) {
      setStatusMessage("Password must be at least 6 characters.");
      return;
    }

    const confirm = await Swal.fire({
      title: 'Change password?',
      text: 'Do you want to change your password now?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, change',
    });

    if (!confirm.isConfirmed) return;

    try {
      await changePassword(password);
      setPassword("");
      setStatusMessage("Password changed successfully.");
      Swal.fire({ title: 'Changed', text: 'Password changed successfully.', icon: 'success' });
    } catch (error) {
      setStatusMessage(error.message || "Unable to update password.");
      Swal.fire({ title: 'Error', text: error?.message || 'Unable to change password.', icon: 'error' });
    }
  };

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-lg font-semibold text-stone-600">Loading profile...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="section-title">Your profile</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-[2rem] bg-white p-8 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100">
          <h2 className="text-xl font-semibold text-stone-900">Profile details</h2>
          <p className="mt-2 text-sm text-stone-500">Update your name and phone number. Email is tied to your account.</p>

          <form onSubmit={handleProfileSave} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="text-sm font-semibold text-stone-700">Full Name</span>
                <p className="text-xs text-stone-500">Current: {profile?.name || user?.displayName || '—'}</p>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input w-full rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900"
                  placeholder="Full name"
                  required
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm font-semibold text-stone-700">Email</span>
                <input
                  value={email}
                  disabled
                  className="input w-full rounded-3xl border border-stone-200 bg-stone-100 px-4 py-3 text-sm text-stone-500"
                />
              </label>
            </div>

            <label className="space-y-2">
              <span className="text-sm font-semibold text-stone-700">Phone Number</span>
              <p className="text-xs text-stone-500">Current: {profile?.phone || 'Not added yet'}</p>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input w-full rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900"
                placeholder="Phone number"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button type="submit" className="rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600">
                Save changes
              </button>
              <button type="button" onClick={logOut} className="rounded-full border border-stone-200 px-6 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50">
                Logout
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-[2rem] bg-white p-8 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100">
          <h2 className="text-xl font-semibold text-stone-900">Security</h2>
          <p className="mt-2 text-sm text-stone-500">Change your password when needed.</p>

          <form onSubmit={handlePasswordSave} className="mt-6 space-y-4">
            <label className="space-y-2">
              <span className="text-sm font-semibold text-stone-700">New Password</span>
              <div className="flex items-center gap-2">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input flex-1 w-full rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900"
                  placeholder="Enter new password"
                  minLength={6}
                  required
                />
                <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-stone-600">
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </label>
            <button type="submit" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-800">
              Change password
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-[2rem] bg-white p-8 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-stone-900">Previous orders</h2>
            <p className="mt-2 text-sm text-stone-500">Your recent MangoMart purchases.</p>
          </div>
          <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700">{orders.length} orders</span>
        </div>

        <div className="mt-6 space-y-4">
          {orders.length ? (
            orders.map((order) => (
              <article key={order._id} className="rounded-3xl border border-stone-100 bg-stone-50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-stone-500">Order ID {order._id}</p>
                    <p className="mt-1 text-lg font-semibold text-stone-900">{order.items.map((item) => item.productName).join(", ")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-stone-500">Total</p>
                    <p className="text-lg font-semibold text-stone-900">৳{order.total}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-sm text-stone-600">
                  <span className="rounded-full bg-white px-3 py-2">Payment: {normalizePaymentStatus(order.paymentStatus)}</span>
                  <span className="rounded-full bg-white px-3 py-2">Status: {order.fulfillmentStatus}</span>
                  <span className="rounded-full bg-white px-3 py-2">Ordered: {new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
              </article>
            ))
          ) : (
            <p className="text-sm text-stone-500">No previous orders available.</p>
          )}
        </div>
      </section>

      {statusMessage && <p className="rounded-3xl bg-amber-50 px-5 py-4 text-sm text-stone-700">{statusMessage}</p>}
    </div>
  );
};

export default Profile;
