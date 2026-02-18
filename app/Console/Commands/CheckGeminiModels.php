<?php

namespace App\Console\Commands;

use App\Services\GeminiService;
use Illuminate\Console\Command;

class CheckGeminiModels extends Command
{
    protected $signature = 'gemini:check-models';
    protected $description = 'Check available Gemini models';

    public function handle(GeminiService $geminiService)
    {
        $this->info('Checking available Gemini models...');
        
        try {
            $models = $geminiService->listAvailableModels();
            
            if (empty($models)) {
                $this->error('No models found. Please check your API key.');
                return 1;
            }

            $this->info('Available models:');
            $this->newLine();
            
            $table = [];
            foreach ($models as $model) {
                $table[] = [
                    'name' => $model['name'] ?? 'N/A',
                    'display_name' => $model['displayName'] ?? 'N/A',
                    'description' => $model['description'] ?? 'N/A',
                    'supported_methods' => implode(', ', $model['supportedGenerationMethods'] ?? []),
                ];
            }
            
            $this->table(
                ['Name', 'Display Name', 'Description', 'Supported Methods'],
                $table
            );
            
            // แสดง models ที่รองรับ generateContent
            $this->newLine();
            $this->info('Models that support generateContent:');
            $generateContentModels = array_filter($models, function($model) {
                return in_array('generateContent', $model['supportedGenerationMethods'] ?? []);
            });
            
            foreach ($generateContentModels as $model) {
                $this->line('  - ' . ($model['name'] ?? 'N/A'));
            }
            
            return 0;
        } catch (\Exception $e) {
            $this->error('Error: ' . $e->getMessage());
            return 1;
        }
    }
}

