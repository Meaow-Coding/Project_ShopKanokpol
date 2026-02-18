import React from 'react';

export const ProductSkeleton = () => {
    return (
        <div className="border border-gray-200 rounded-lg p-3 animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-4">
                <div className="flex flex-col gap-1.5">
                    {/* ชื่อสินค้า */}
                    <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                    {/* รหัสสินค้า */}
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    {/* ราคา */}
                    <div className="h-6 bg-gray-200 rounded w-2/3"></div>
                </div>
                <div className="flex flex-col gap-3">
                    {/* ปุ่มเพิ่มสินค้า */}
                    <div className="h-12 bg-gray-200 rounded-lg"></div>
                </div>
            </div>
        </div>
    );
};

export const OrderSkeleton = () => {
    return (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-3 sm:p-4 animate-pulse">
            <div className="flex flex-wrap items-start gap-3 sm:gap-4">
                <div className="flex-1 min-w-[220px] space-y-1">
                    <div className="h-5 bg-gray-200 rounded w-32"></div>
                    <div className="h-4 bg-gray-200 rounded w-40"></div>
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                </div>
                <div className="h-5 bg-gray-200 rounded w-24"></div>
                <div className="h-5 bg-gray-200 rounded w-20"></div>
                <div className="ml-auto text-right">
                    <div className="h-4 bg-gray-200 rounded w-20 mb-1"></div>
                    <div className="h-6 bg-gray-200 rounded w-32"></div>
                </div>
            </div>
            <div className="mt-3 flex flex-wrap justify-end gap-2">
                <div className="h-8 bg-gray-200 rounded w-24"></div>
                <div className="h-8 bg-gray-200 rounded w-16"></div>
                <div className="h-8 bg-gray-200 rounded w-24"></div>
            </div>
        </div>
    );
};

export const ProductListSkeleton = ({ count = 5 }) => {
    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 mb-2 space-y-3">
            {Array.from({ length: count }).map((_, index) => (
                <ProductSkeleton key={index} />
            ))}
        </div>
    );
};

// Skeleton สำหรับ Cart Section
export const CartSkeleton = () => {
    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-32"></div>
            {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-3">
                    <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                </div>
            ))}
            <div className="h-8 bg-gray-200 rounded w-full mt-4"></div>
        </div>
    );
};

// Skeleton สำหรับ Summary Section
export const SummarySkeleton = () => {
    return (
        <div className="bg-white rounded-lg shadow-2xl p-4 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-48 mb-4"></div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-16"></div></th>
                            <th className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-24"></div></th>
                            <th className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-16"></div></th>
                            <th className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-20"></div></th>
                            <th className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-20"></div></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <tr key={index}>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-8"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-32"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-16"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="mt-4 h-12 bg-gray-200 rounded"></div>
            <div className="mt-4 flex justify-end gap-2">
                <div className="h-10 bg-gray-200 rounded w-24"></div>
                <div className="h-10 bg-gray-200 rounded w-32"></div>
            </div>
        </div>
    );
};

export const OrderListSkeleton = ({ count = 5 }) => {
    return (
        <div className="space-y-3">
            {Array.from({ length: count }).map((_, index) => (
                <OrderSkeleton key={index} />
            ))}
        </div>
    );
};
