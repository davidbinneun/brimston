
import React, { useState, useEffect } from 'react';
import { Server } from '@/entities/Server';
import { User } from '@/entities/User';
import ServerForm from '../components/servers/ServerForm';
import ServerList from '../components/servers/ServerList';
import { Loader2, Server as ServerIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ServersPage() {
    const [servers, setServers] = useState([]);
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [editingServer, setEditingServer] = useState(null);
    const navigate = useNavigate();

    const loadServers = async () => {
        setIsLoading(true);
        try {
            const currentUser = await User.me();
            setUser(currentUser);
            const userServers = await Server.filter({ created_by: currentUser.email });
            setServers(userServers);
        } catch (e) {
            navigate(createPageUrl('Index'));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadServers();
    }, []);

    const handleSave = async (serverData) => {
        if (editingServer) {
            await Server.update(editingServer.id, serverData);
        } else {
            await Server.create(serverData);
        }
        setEditingServer(null);
        await loadServers();
    };

    const handleDelete = async (serverId) => {
        // If the deleted server was the last selected one, clear persistence
        if (serverId === localStorage.getItem('lastServerId')) {
            localStorage.removeItem('lastServerId');
        }
        await Server.delete(serverId);
        await loadServers();
    };

    // Handler for selecting a server from the list to access its dashboard
    const handleSelectServer = (serverId) => {
        // Persist the selected server ID so the app remembers it
        localStorage.setItem('lastServerId', serverId);
        // Navigate to the Dashboard for the selected server
        navigate(createPageUrl(`Dashboard?serverId=${serverId}`));
    };

    if (isLoading && !user) {
        return (
            <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 text-yellow-400 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                    <Card className="bg-texture-gray border border-gray-500">
                        <CardHeader className="bg-black text-white">
                            <CardTitle className="flex items-center">
                                <ServerIcon className="mr-2" /> Add/Edit Server
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4">
                            <ServerForm
                                server={editingServer}
                                onSave={handleSave}
                                onCancel={() => setEditingServer(null)}
                            />
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-2">
                    <Card className="bg-texture-gray border border-gray-500">
                        <CardHeader className="bg-black text-white">
                            <CardTitle className="flex items-center">
                                <ServerIcon className="mr-2" /> My Servers
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-4">
                            <ServerList
                                servers={servers}
                                onEdit={setEditingServer}
                                onDelete={handleDelete}
                                onSelectServer={handleSelectServer}
                                isLoading={isLoading}
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
