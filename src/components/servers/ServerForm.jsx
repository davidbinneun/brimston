
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function ServerForm({ server, onSave, onCancel }) {
    const [formData, setFormData] = useState({
        name: '',
        ip: '',
        port: '',
        rcon_password: ''
    });

    useEffect(() => {
        if (server) {
            setFormData({
                name: server.name || '',
                ip: server.ip || '',
                port: server.port || '',
                rcon_password: server.rcon_password || ''
            });
        } else {
            setFormData({ name: '', ip: '', port: '', rcon_password: '' });
        }
    }, [server]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const dataToSave = {
            ...formData,
            port: parseInt(formData.port, 10)
        };
        onSave(dataToSave);
        setFormData({ name: '', ip: '', port: '', rcon_password: '' }); // Reset form
    };

    const isEditing = !!server;

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="name" className="block text-sm font-medium text-black mb-1">Server Name</label>
                <input 
                    id="name" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange} 
                    placeholder="e.g. My Fun House" 
                    required 
                    className="w-full p-2 border border-gray-500 text-black input-textured" 
                />
            </div>
            <div>
                <label htmlFor="ip" className="block text-sm font-medium text-black mb-1">IP Address</label>
                <input 
                    id="ip" 
                    name="ip" 
                    value={formData.ip} 
                    onChange={handleChange} 
                    placeholder="e.g. 123.45.67.89" 
                    required 
                    className="w-full p-2 border border-gray-500 text-black input-textured" 
                />
            </div>
            <div>
                <label htmlFor="port" className="block text-sm font-medium text-black mb-1">Port</label>
                <input 
                    id="port" 
                    name="port" 
                    type="number" 
                    value={formData.port} 
                    onChange={handleChange} 
                    placeholder="e.g. 19567" 
                    required 
                    className="w-full p-2 border border-gray-500 text-black input-textured" 
                />
            </div>
            <div>
                <label htmlFor="rcon_password" className="block text-sm font-medium text-black mb-1">RCON Password</label>
                <input 
                    id="rcon_password" 
                    name="rcon_password" 
                    type="password" 
                    value={formData.rcon_password} 
                    onChange={handleChange} 
                    placeholder="••••••••" 
                    className="w-full p-2 border border-gray-500 text-black input-textured" 
                />
            </div>
            <div className="flex justify-end gap-2 pt-4">
                {isEditing && (
                    <Button 
                        type="button" 
                        variant="ghost" 
                        onClick={onCancel}
                        className="text-black hover:bg-gray-500/50"
                    >
                        Cancel
                    </Button>
                )}
                <Button 
                    type="submit" 
                    className="btn-orange-textured"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    {isEditing ? 'Save Changes' : 'Add Server'}
                </Button>
            </div>
        </form>
    );
}
