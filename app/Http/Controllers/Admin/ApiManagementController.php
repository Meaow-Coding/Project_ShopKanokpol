<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ApiSetting;
use App\Models\PrintClient;
use App\Models\PrintJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

class ApiManagementController extends Controller
{
    public function index()
    {
        $apis = Schema::hasTable('api_settings')
            ? ApiSetting::orderBy('id')->get(['id', 'key', 'name', 'is_enabled'])
            : [];
        $clients = PrintClient::orderBy('last_seen_at', 'desc')->get();
        $jobs = PrintJob::with('order')->orderBy('created_at', 'desc')->limit(100)->get();

        return Inertia::render('Admin/ApiManagement', [
            'apis' => $apis,
            'clients' => $clients,
            'jobs' => $jobs,
        ]);
    }

    /**
     * หน้ารายการรอปริ้น (แสดงหลังล็อกอิน)
     */
    public function printQueue()
    {
        $jobs = PrintJob::with('order')->orderBy('created_at', 'desc')->limit(200)->get();
        return Inertia::render('Admin/PrintQueue', ['jobs' => $jobs]);
    }

    public function toggleApi(Request $request)
    {
        $request->validate(['id' => 'required|exists:api_settings,id']);
        $api = ApiSetting::findOrFail($request->id);
        $api->is_enabled = !$api->is_enabled;
        $api->save();
        return response()->json(['success' => true, 'is_enabled' => $api->is_enabled]);
    }

    public function toggleClient(Request $request)
    {
        $request->validate(['id' => 'required|exists:print_clients,id']);
        $client = PrintClient::findOrFail($request->id);
        $client->is_allowed = !$client->is_allowed;
        $client->save();
        return response()->json(['success' => true, 'is_allowed' => $client->is_allowed]);
    }
}
