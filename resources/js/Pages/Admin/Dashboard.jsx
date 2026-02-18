import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function Dashboard({ stats }) {
    const { auth } = usePage().props;
    const isAdmin = auth?.user?.role === 'admin';

    return (
        <AppLayout title="เครื่องมือ Admin">
            <Head title="เครื่องมือ Admin" />
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-yellow-50 py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
                {/* Animated Background Elements */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl animate-pulse"></div>
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-yellow-200/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-200/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                </div>

                <div className="max-w-7xl mx-auto relative z-10">
                    <div className="mb-10 text-center">
                        <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-blue-600 via-red-500 to-yellow-500 bg-clip-text text-transparent mb-3">
                            เครื่องมือ Admin
                        </h1>
                        <p className="text-gray-600 text-lg">จัดการระบบและเครื่องมือต่างๆ</p>
                    </div>
                    
                    <div className={`grid grid-cols-1 md:grid-cols-2 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} gap-6`}>
                        {/* Card 1 - Products Count (Blue Crystal) */}
                        <div className="group relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-blue-600/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                            <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-blue-300/50 shadow-lg 
                                transform transition-all duration-500 ease-out
                                group-hover:scale-105 group-hover:-translate-y-2 
                                group-hover:shadow-2xl group-hover:shadow-blue-500/50
                                group-hover:border-blue-400/80">
                            <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-bold text-blue-900 group-hover:text-blue-700 transition-colors">สินค้าทั้งหมด</h3>
                                    <div className="w-14 h-14 bg-gradient-to-br from-blue-400/30 to-blue-600/30 rounded-xl flex items-center justify-center
                                        group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300
                                        shadow-lg shadow-blue-500/30">
                                        <svg className="w-7 h-7 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                    </div>
                                </div>
                                <p className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent mb-2 
                                    group-hover:scale-110 transition-transform duration-300 inline-block">
                                    {stats.products_count}
                                </p>
                                <p className="text-sm text-blue-700/70 font-medium">รายการสินค้าในระบบ</p>
                            </div>
                        </div>

                        {/* Card 2 - ลูกค้า (Green Crystal) */}
                        <Link href="/admin/customers" className="group block h-full relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/20 to-emerald-600/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                            <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-emerald-300/50 shadow-lg 
                                transform transition-all duration-500 ease-out
                                group-hover:scale-105 group-hover:-translate-y-2 
                                group-hover:shadow-2xl group-hover:shadow-emerald-500/50
                                group-hover:border-emerald-400/80
                                flex flex-col justify-center items-center text-center cursor-pointer">
                                <div className="w-20 h-20 bg-gradient-to-br from-emerald-400/30 to-emerald-600/30 rounded-2xl flex items-center justify-center mb-4
                                    group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300
                                    shadow-lg shadow-emerald-500/30">
                                    <svg className="w-10 h-10 text-emerald-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-emerald-700 transition-colors">ลูกค้า</h3>
                                <p className="text-gray-600 group-hover:text-gray-800 transition-colors">รายชื่อลูกค้า ค้นหา เพิ่ม/แก้ไข/ลบ import .xlsx</p>
                            </div>
                        </Link>

                        {/* Card 3 - Manage Products Link (Red Crystal) */}
                        <Link href="/products" className="group block h-full relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-red-400/20 to-red-600/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                            <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-red-300/50 shadow-lg 
                                transform transition-all duration-500 ease-out
                                group-hover:scale-105 group-hover:-translate-y-2 
                                group-hover:shadow-2xl group-hover:shadow-red-500/50
                                group-hover:border-red-400/80
                                flex flex-col justify-center items-center text-center cursor-pointer">
                                <div className="w-20 h-20 bg-gradient-to-br from-red-400/30 to-red-600/30 rounded-2xl flex items-center justify-center mb-4
                                    group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300
                                    shadow-lg shadow-red-500/30">
                                    <svg className="w-10 h-10 text-red-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-red-700 transition-colors">จัดการสินค้า</h3>
                                <p className="text-gray-600 group-hover:text-gray-800 transition-colors">คลิกเพื่อ เพิ่ม/ลบ/แก้ไข รายการสินค้า</p>
                            </div>
                        </Link>

                        {/* Card 3 - AI Control Link (Yellow Crystal) - Only for Admin */}
                        {isAdmin && (
                            <Link href="/admin/ai-control" className="group block h-full relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-yellow-400/20 to-yellow-600/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-yellow-300/50 shadow-lg 
                                    transform transition-all duration-500 ease-out
                                    group-hover:scale-105 group-hover:-translate-y-2 
                                    group-hover:shadow-2xl group-hover:shadow-yellow-500/50
                                    group-hover:border-yellow-400/80
                                    flex flex-col justify-center items-center text-center cursor-pointer">
                                    <div className="w-20 h-20 bg-gradient-to-br from-yellow-400/30 to-yellow-600/30 rounded-2xl flex items-center justify-center mb-4
                                        group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300
                                        shadow-lg shadow-yellow-500/30">
                                        <svg className="w-10 h-10 text-yellow-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-yellow-700 transition-colors">AI Control</h3>
                                    <p className="text-gray-600 group-hover:text-gray-800 transition-colors">ส่ง prompt คำสั่งให้ AI</p>
                                </div>
                            </Link>
                        )}

                        {/* Card 4 - FRM Editor Link (Blue Crystal) - Only for Admin */}
                        {isAdmin && (
                            <Link href="/admin/frm-editor" className="group block h-full relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-cyan-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-blue-300/50 shadow-lg 
                                    transform transition-all duration-500 ease-out
                                    group-hover:scale-105 group-hover:-translate-y-2 
                                    group-hover:shadow-2xl group-hover:shadow-blue-500/50
                                    group-hover:border-blue-400/80
                                    flex flex-col justify-center items-center text-center cursor-pointer">
                                    <div className="w-20 h-20 bg-gradient-to-br from-blue-400/30 to-cyan-500/30 rounded-2xl flex items-center justify-center mb-4
                                        group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300
                                        shadow-lg shadow-blue-500/30">
                                        <svg className="w-10 h-10 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-700 transition-colors">FRM Editor</h3>
                                    <p className="text-gray-600 group-hover:text-gray-800 transition-colors">แก้ไขและจัดการฟอร์ม .FRM</p>
                                </div>
                            </Link>
                        )}

                        {/* Card - จัดการประเภทบิล - Only for Admin */}
                        {isAdmin && (
                            <Link href="/admin/bill-types" className="group block h-full relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-slate-400/20 to-slate-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-slate-300/50 shadow-lg 
                                    transform transition-all duration-500 ease-out
                                    group-hover:scale-105 group-hover:-translate-y-2 
                                    group-hover:shadow-2xl group-hover:shadow-slate-500/50
                                    group-hover:border-slate-400/80
                                    flex flex-col justify-center items-center text-center cursor-pointer">
                                    <div className="w-20 h-20 bg-gradient-to-br from-slate-400/30 to-slate-500/30 rounded-2xl flex items-center justify-center mb-4
                                        group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300
                                        shadow-lg shadow-slate-500/30">
                                        <svg className="w-10 h-10 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-slate-700 transition-colors">จัดการประเภทบิล</h3>
                                    <p className="text-gray-600 group-hover:text-gray-800 transition-colors">เพิ่ม ลบ แก้ไข ประเภทบิล (B01, B02...)</p>
                                </div>
                            </Link>
                        )}

                        {/* Card 5 - จัดการ API (เปิด/ปิด API, ปลายทางปริ้น) - Only for Admin */}
                        {isAdmin && (
                            <Link href="/admin/api-management" className="group block h-full relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-teal-400/20 to-cyan-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-teal-300/50 shadow-lg 
                                    transform transition-all duration-500 ease-out
                                    group-hover:scale-105 group-hover:-translate-y-2 
                                    group-hover:shadow-2xl group-hover:shadow-teal-500/50
                                    group-hover:border-teal-400/80
                                    flex flex-col justify-center items-center text-center cursor-pointer">
                                    <div className="w-20 h-20 bg-gradient-to-br from-teal-400/30 to-cyan-500/30 rounded-2xl flex items-center justify-center mb-4
                                        group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300
                                        shadow-lg shadow-teal-500/30">
                                        <svg className="w-10 h-10 text-teal-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-teal-700 transition-colors">จัดการ API</h3>
                                    <p className="text-gray-600 group-hover:text-gray-800 transition-colors">เปิด/ปิด API, ปลายทางปริ้น, งานที่ส่งมา</p>
                                </div>
                            </Link>
                        )}

                        {/* Card 6 - FRM Editor (ใหม่) - ปิดชั่วคราว (unactive) */}
                        {/* {isAdmin && (
                            <Link href="/admin/frm-editor-new" className="group block h-full relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-indigo-400/20 to-purple-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <div className="relative h-full bg-white/40 backdrop-blur-xl rounded-2xl p-6 border border-indigo-300/50 shadow-lg 
                                    transform transition-all duration-500 ease-out
                                    group-hover:scale-105 group-hover:-translate-y-2 
                                    group-hover:shadow-2xl group-hover:shadow-indigo-500/50
                                    group-hover:border-indigo-400/80
                                    flex flex-col justify-center items-center text-center cursor-pointer">
                                    <div className="w-20 h-20 bg-gradient-to-br from-indigo-400/30 to-purple-500/30 rounded-2xl flex items-center justify-center mb-4
                                        group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300
                                        shadow-lg shadow-indigo-500/30">
                                        <svg className="w-10 h-10 text-indigo-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-indigo-700 transition-colors">FRM Editor (ใหม่)</h3>
                                    <p className="text-gray-600 group-hover:text-gray-800 transition-colors">แก้ไขฟอร์ม .FRM แบบ Modular (TypeScript, Zustand)</p>
                                </div>
                            </Link>
                        )} */}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}