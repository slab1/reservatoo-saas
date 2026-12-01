import { tableApi } from './table';
import { supabase } from '@/integrations/supabase/client';

describe('tableApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getRealtimeStatus', () => {
    it('should return empty array when locationId is empty string', async () => {
      const result = await tableApi.getRealtimeStatus('');

      expect(result).toEqual([]);
    });

    it('should return empty array when locationId is null', async () => {
      const result = await tableApi.getRealtimeStatus(null as any);

      expect(result).toEqual([]);
    });

    it('should call supabase.rpc with valid locationId', async () => {
      const mockRpc = jest.fn().mockResolvedValue({
        data: [
          { table_id: 't1', table_number: 'T-01', current_status: 'available', capacity: 4, section: 'Main' }
        ],
        error: null
      });

      (supabase.rpc as jest.Mock) = mockRpc;

      const result = await tableApi.getRealtimeStatus('valid-location-id');

      expect(mockRpc).toHaveBeenCalledWith(
        'get_table_status_realtime' as any,
        expect.objectContaining({
          p_location_id: 'valid-location-id'
        })
      );
      expect(result).toHaveLength(1);
      expect(result[0].table_number).toBe('T-01');
    });

    it('should return empty array when rpc returns error', async () => {
      const mockRpc = jest.fn().mockResolvedValue({
        data: null,
        error: { message: 'RPC error' }
      });

      (supabase.rpc as jest.Mock) = mockRpc;

      const result = await tableApi.getRealtimeStatus('valid-location-id');

      expect(result).toEqual([]);
    });
  });

  describe('getByLocationId', () => {
    it('should return empty array when locationId is empty string', async () => {
      const result = await tableApi.getByLocationId('');

      expect(result).toEqual([]);
    });
  });

  describe('update', () => {
    it('should return null when id is empty', async () => {
      const result = await tableApi.update('', { is_available: false });

      expect(result).toBeNull();
    });
  });
});