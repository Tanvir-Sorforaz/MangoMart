import { useContext, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthContext } from '../../providers/AuthContext';
import api from '../../services/api';
import { LOCAL_KEYS, readLocalCollection, writeLocalCollection } from '../../services/localStore';
import { SkeletonBlock } from '../SharedComponents/SkeletonCard';

const AdminMenu = () => {
    const { profile } = useContext(AuthContext);
    const { register, handleSubmit, reset } = useForm();
    const [categories, setCategories] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadCategories = async () => {
            setIsLoading(true);
            try {
                const response = await api.get('/categories');
                setCategories(response.data || []);
            } catch {
                setCategories(readLocalCollection(LOCAL_KEYS.categories, []));
            } finally {
                setIsLoading(false);
            }
        };

        loadCategories();
    }, []);

    const addCategory = (values) => {
        const nextCategories = [...categories, {
            name: values.name,
            season: values.season,
            qualityGrades: values.qualityGrades.split(',').map((item) => item.trim()),
        }];
        setCategories(nextCategories);
        writeLocalCollection(LOCAL_KEYS.categories, nextCategories);
        reset();
    };

    if (profile?.role === 'admin') {
        return (
            <div className="space-y-6">
                <div>
                    <p className="eyebrow">Quality controls</p>
                    <h1 className="section-title">Manage categories and quality grades</h1>
                </div>
                <form onSubmit={handleSubmit(addCategory)} className="grid gap-4 rounded-[1.75rem] bg-white p-6 shadow-sm ring-1 ring-orange-100 md:grid-cols-3">
                    <input {...register('name', { required: true })} className="input input-bordered rounded-2xl border-stone-200 bg-white" placeholder="Category name" />
                    <input {...register('season', { required: true })} className="input input-bordered rounded-2xl border-stone-200 bg-white" placeholder="Season window" />
                    <input {...register('qualityGrades', { required: true })} className="input input-bordered rounded-2xl border-stone-200 bg-white" placeholder="A+, A, B" />
                    <button type="submit" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white md:col-span-3 md:justify-self-start">Add category</button>
                </form>
                <div className="grid gap-4 md:grid-cols-2">
                    {isLoading ? (
                        Array.from({ length: 4 }).map((_, index) => (
                            <article key={index} className="rounded-[1.5rem] bg-orange-50 p-5">
                                <SkeletonBlock className="h-6 w-28" />
                                <SkeletonBlock className="mt-3 h-4 w-24" />
                                <SkeletonBlock className="mt-4 h-3 w-full" />
                            </article>
                        ))
                    ) : (
                        categories.map((category) => (
                            <article key={category.name} className="rounded-[1.5rem] bg-orange-50 p-5">
                                <p className="font-serif text-2xl font-bold text-stone-900">{category.name}</p>
                                <p className="mt-2 text-sm text-stone-500">{category.season}</p>
                                <p className="mt-3 text-xs font-bold uppercase tracking-[0.25em] text-orange-600">{category.qualityGrades.join(' / ')}</p>
                            </article>
                        ))
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <p className="eyebrow">Grading guide</p>
                <h1 className="section-title">Understand mango quality before pricing or buying</h1>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
                {isLoading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                        <article key={index} className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-orange-100">
                            <SkeletonBlock className="h-6 w-28" />
                            <SkeletonBlock className="mt-3 h-4 w-24" />
                            <SkeletonBlock className="mt-4 h-4 w-full" />
                        </article>
                    ))
                ) : (
                    categories.map((category) => (
                        <article key={category.name} className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-orange-100">
                            <p className="font-serif text-2xl font-bold text-stone-900">{category.name}</p>
                            <p className="mt-2 text-sm text-stone-500">Season: {category.season}</p>
                            <p className="mt-3 text-sm leading-7 text-stone-600">Recommended grades: {category.qualityGrades.join(', ')}</p>
                        </article>
                    ))
                )}
            </div>
        </div>
    );
};

export default AdminMenu;