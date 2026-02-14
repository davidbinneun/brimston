import React, { useEffect, useState } from 'react';
import { User } from '@/entities/User';
import { Server } from '@/entities/Server';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Loader2,LogIn } from 'lucide-react';

export default function IndexPage() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkUser = async () => {
            try {
                const user = await User.me();
                const userServers = await Server.filter({ created_by: user.email });
                
                if (userServers.length === 0) {
                    // No servers, go to Servers page
                    navigate(createPageUrl('Servers'));
                } else {
                    const lastServerId = localStorage.getItem('lastServerId');
                    if (lastServerId) {
                        navigate(createPageUrl(`Dashboard?serverId=${lastServerId}`));
                    } else {
                        navigate(createPageUrl('Servers'));
                    }
                }
            } catch (error) {
                // User not logged in
                setLoading(false);
            }
        };
        checkUser();
    }, [navigate]);

    const handleLogin = async () => {
        setLoading(true);
        await User.login();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-900">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center h-screen p-4 text-center bg-texture-clouds">
            <div className="bg-black/50 p-8 rounded-lg">
                <h1 className="text-5xl font-bold text-orange-500 mb-4" style={{ textShadow: '2px 2px 4px #000' }}>Brimstone</h1>
                <p className="text-lg text-gray-200 mb-8 max-w-2xl" style={{ textShadow: '1px 1px 2px #000' }}>The ultimate tool for managing your game server with the power of your voice.</p>
                <Button 
                    onClick={handleLogin} 
                    size="lg" 
                    className="btn-orange-textured"
                >
                    <LogIn className="mr-2 h-5 w-5" />
                    Login with Google to Continue
                </Button>
            </div>
        </div>
    );
}