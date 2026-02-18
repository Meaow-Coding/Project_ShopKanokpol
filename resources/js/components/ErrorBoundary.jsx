import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
        this.setState({
            error: error,
            errorInfo: errorInfo
        });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full">
                        <h1 className="text-2xl font-bold text-red-600 mb-4">เกิดข้อผิดพลาด</h1>
                        <p className="text-gray-700 mb-4">
                            เกิดข้อผิดพลาดในการโหลดหน้าเว็บ กรุณาลองรีเฟรชหน้าเว็บ
                        </p>
                        {this.state.error && (
                            <details className="mt-4">
                                <summary className="cursor-pointer text-sm text-gray-600 mb-2">
                                    รายละเอียดข้อผิดพลาด
                                </summary>
                                <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto max-h-40">
                                    {this.state.error.toString()}
                                    {this.state.errorInfo && (
                                        <div className="mt-2">
                                            {this.state.errorInfo.componentStack}
                                        </div>
                                    )}
                                </pre>
                            </details>
                        )}
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-4 w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                        >
                            รีเฟรชหน้าเว็บ
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
