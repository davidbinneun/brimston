import React from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Edit, Trash2, ChevronRight, Loader2 } from 'lucide-react';

export default function ServerList({ servers, onEdit, onDelete, isLoading }) {
  const navigate = useNavigate();

  const handleManage = (serverId) => {
    navigate(createPageUrl(`Dashboard?serverId=${serverId}`));
  };

  return (
    <div>
      {isLoading ? (
        <div className="flex justify-center items-center h-32">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
        </div>
      ) : servers.length === 0 ? (
        <p className="text-black text-center py-8">
          You haven't added any servers yet. Use the form to add one.
        </p>
      ) : (
        <ul className="space-y-3">
          {servers.map((server) => (
            <li
              key={server.id}
              className="p-3 border border-gray-500 flex items-center justify-between bg-texture-white"
            >
              <div>
                <p className="font-bold text-black">{server.name}</p>
                <p className="text-sm text-gray-600">{server.ip}:{server.port}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => onEdit(server)}
                  className="text-gray-600 hover:text-black hover:bg-black/10"
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => onDelete(server.id)}
                  className="text-gray-600 hover:text-red-600 hover:bg-red-100"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
                <Button 
                  onClick={() => handleManage(server.id)}
                  className="btn-orange-textured"
                >
                  Manage <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}