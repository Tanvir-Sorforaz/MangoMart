import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { FaEnvelopeOpenText, FaPhoneVolume } from "react-icons/fa6";
import { loadCaptchaEnginge, LoadCanvasTemplate, validateCaptcha } from "react-simple-captcha";

const ContactUs = () => {
    const { register, handleSubmit, reset, formState: { errors } } = useForm();
    const [captchaValue, setCaptchaValue] = useState("");

    useEffect(() => {
        loadCaptchaEnginge(6);
    }, []);

    const onSubmit = (data) => {
        if (!validateCaptcha(captchaValue)) {
            Swal.fire({ icon: "error", title: "Captcha mismatch", text: "Please enter the security text correctly." });
            return;
        }

        Swal.fire({
            icon: "success",
            title: "Message queued",
            text: `Thanks ${data.name}. The MangoMart support desk will review your note.`
        });
        reset();
        setCaptchaValue("");
        loadCaptchaEnginge(6);
    };

    return (
        <div className="space-y-10 pb-12">
            <Helmet>
                <title>MangoMart | Contact</title>
            </Helmet>

            <section className="rounded-[2rem] bg-[linear-gradient(135deg,_#40210f,_#915018,_#ffb347)] px-6 py-12 text-white md:px-10">
                <p className="eyebrow text-amber-200">Support and operations</p>
                <h1 className="font-serif text-4xl font-bold md:text-6xl">Contact the platform team for seller verification, order issues, or account reviews.</h1>
            </section>

            <section className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
                <div className="space-y-5 rounded-[1.75rem] bg-stone-950 p-8 text-white shadow-xl">
                    <h2 className="font-serif text-3xl font-bold">Reach MangoMart</h2>
                    <p className="text-sm leading-7 text-stone-300">Use this form for seller verification escalations, order delivery issues, or admin appeals around blocked accounts.</p>
                    <div className="rounded-[1.25rem] bg-white/5 p-5">
                        <p className="flex items-center gap-3 text-lg font-semibold"><FaPhoneVolume /> +880 1700 112233</p>
                        <p className="mt-2 text-sm text-stone-300">Daily support: 8:00 AM - 10:00 PM</p>
                    </div>
                    <div className="rounded-[1.25rem] bg-white/5 p-5">
                        <p className="flex items-center gap-3 text-lg font-semibold"><FaEnvelopeOpenText /> support@mangomart.local</p>
                        <p className="mt-2 text-sm text-stone-300">Average response time: under 2 hours during peak season.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 rounded-[1.75rem] bg-white p-8 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100">
                    <div className="grid gap-5 md:grid-cols-2">
                        <label className="space-y-2 text-sm font-semibold text-stone-700">
                            Name
                            <input {...register("name", { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="Your name" />
                            {errors.name && <span className="text-xs text-red-500">Name is required.</span>}
                        </label>
                        <label className="space-y-2 text-sm font-semibold text-stone-700">
                            Email
                            <input {...register("email", { required: true })} className="input input-bordered w-full rounded-2xl border-stone-200 bg-white" placeholder="you@example.com" />
                            {errors.email && <span className="text-xs text-red-500">Email is required.</span>}
                        </label>
                    </div>

                    <label className="space-y-2 text-sm font-semibold text-stone-700">
                        Topic
                        <select {...register("topic", { required: true })} className="select select-bordered w-full rounded-2xl border-stone-200 bg-white">
                            <option value="">Choose a topic</option>
                            <option value="seller-verification">Seller verification</option>
                            <option value="order-support">Order support</option>
                            <option value="payments">Payments or invoices</option>
                            <option value="account-review">Account review</option>
                        </select>
                    </label>

                    <label className="space-y-2 text-sm font-semibold text-stone-700">
                        Message
                        <textarea {...register("message", { required: true, minLength: 20 })} rows="6" className="textarea textarea-bordered w-full rounded-[1.25rem] border-stone-200 bg-white" placeholder="Describe the issue clearly." />
                        {errors.message && <span className="text-xs text-red-500">Please provide at least 20 characters.</span>}
                    </label>

                    <div className="rounded-[1.25rem] bg-orange-50 p-4">
                        <p className="mb-3 text-sm font-semibold text-stone-700">Security check</p>
                        <LoadCanvasTemplate reloadColor="orange" />
                        <input value={captchaValue} onChange={(event) => setCaptchaValue(event.target.value)} className="input input-bordered mt-3 w-full rounded-2xl border-stone-200 bg-white" placeholder="Enter captcha text" />
                    </div>

                    <button type="submit" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:bg-orange-500">
                        Send to support
                    </button>
                </form>
            </section>
        </div>
    );
};

export default ContactUs;