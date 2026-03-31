// src/services/gtfs.database.ts
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';

const DB_NAME = 'gtfs-final.db';

let db: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
    if (db) return db;

    // Caminho onde o SQLite espera encontrar o banco
    const dbPath = `${FileSystem.documentDirectory}SQLite/${DB_NAME}`;

    // Cria a pasta SQLite se não existir
    await FileSystem.makeDirectoryAsync(
        `${FileSystem.documentDirectory}SQLite`,
        { intermediates: true }
    );

    // Copia o .db dos assets pro diretório gravável (só na primeira vez)
    const fileInfo = await FileSystem.getInfoAsync(dbPath);
    if (!fileInfo.exists) {
        console.log('📦 Copiando gtfs.db dos assets...');
        const asset = Asset.fromModule(require('../../assets/gtfs-final.db'));
        await asset.downloadAsync();
        await FileSystem.copyAsync({
            from: asset.localUri!,
            to: dbPath,
        });
        console.log('✅ gtfs.db copiado!');
    }

    db = await SQLite.openDatabaseAsync(DB_NAME);
    return db;
}

// ─── Rotas ────────────────────────────────────────────────────────────────────

export interface GtfsRoute {
    route_id: string;
    route_short_name: string;
    route_long_name: string;
    route_color: string;
    route_text_color: string;
}

export async function buscarRotasPorTermo(termo: string): Promise<GtfsRoute[]> {
    const database = await getDb();

    const exatas = await database.getAllAsync<GtfsRoute>(
        `SELECT * FROM routes
     WHERE route_short_name = ?
     LIMIT 10`,
        [termo]
    );

    if (exatas.length > 0) return exatas;

    return await database.getAllAsync<GtfsRoute>(
        `SELECT * FROM routes 
     WHERE route_short_name LIKE ? OR route_long_name LIKE ?
     LIMIT 30`,
        [`%${termo}%`, `%${termo}%`]
    );
}

export async function buscarShapePorLetreiroESentido(
    letreiro: string,
    directionId: number
): Promise<LatLng[]> {
    const database = await getDb();

    const trip = await database.getFirstAsync<{ shape_id: string }>(
        `SELECT t.shape_id
     FROM trips t
     JOIN routes r ON r.route_id = t.route_id
     WHERE r.route_short_name = ?
       AND t.direction_id = ?
     LIMIT 1`,
        [letreiro, directionId]
    );

    if (!trip) return [];

    const points = await database.getAllAsync<{
        shape_pt_lat: number;
        shape_pt_lon: number;
    }>(
        `SELECT shape_pt_lat, shape_pt_lon
     FROM shapes
     WHERE shape_id = ?
     ORDER BY shape_pt_sequence`,
        [trip.shape_id]
    );

    return points.map((p) => ({
        latitude: p.shape_pt_lat,
        longitude: p.shape_pt_lon,
    }));
}

// ─── Shapes ───────────────────────────────────────────────────────────────────

export interface LatLng {
    latitude: number;
    longitude: number;
}

export async function buscarShapePorRota(
    routeId: string,
    directionId: number = 0
): Promise<LatLng[]> {
    const database = await getDb();

    // Pega o shape_id da trip correspondente
    const trip = await database.getFirstAsync<{ shape_id: string }>(
        `SELECT shape_id FROM trips 
     WHERE route_id = ? AND direction_id = ?
     LIMIT 1`,
        [routeId, directionId]
    );

    if (!trip) return [];

    // Busca os pontos do shape
    const points = await database.getAllAsync<{
        shape_pt_lat: number;
        shape_pt_lon: number;
    }>(
        `SELECT shape_pt_lat, shape_pt_lon FROM shapes 
     WHERE shape_id = ? 
     ORDER BY shape_pt_sequence`,
        [trip.shape_id]
    );

    return points.map(p => ({
        latitude: p.shape_pt_lat,
        longitude: p.shape_pt_lon,
    }));
}

// ─── Paradas ──────────────────────────────────────────────────────────────────

export interface GtfsStop {
    stop_id: string;
    stop_name: string;
    stop_lat: number;
    stop_lon: number;
}

export async function buscarParadasPorRota(routeId: string): Promise<GtfsStop[]> {
    const database = await getDb();
    return await database.getAllAsync<GtfsStop>(
        `SELECT DISTINCT s.stop_id, s.stop_name, s.stop_lat, s.stop_lon
     FROM stops s
     JOIN stop_times st ON st.stop_id = s.stop_id
     JOIN trips t ON t.trip_id = st.trip_id
     WHERE t.route_id = ?
     ORDER BY st.stop_sequence`,
        [routeId]
    );
}