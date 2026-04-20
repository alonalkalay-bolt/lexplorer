import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import gdprRecitals from '../../gdpr_recitals.json';

const AddGDPRRecitals = () => {
    const [status, setStatus] = useState('idle');
    const [logs, setLogs] = useState([]);

    const addLog = (msg) => setLogs(prev => [...prev, `${new Date().toISOString().split('T')[1].slice(0, 8)} - ${msg}`]);

    const runMigration = async () => {
        setStatus('migrating');
        setLogs([]);

        try {
            addLog(`Starting upload of ${gdprRecitals.length} GDPR recitals...`);

            let count = 0;
            for (const recital of gdprRecitals) {
                const docId = `gdpr_rec_${recital.number}`;
                const recitalRef = doc(db, 'recitals', docId);
                await setDoc(recitalRef, {
                    number: recital.number,
                    title: recital.title,
                    content: recital.content,
                    regulationId: 'gdpr',
                    recitalId: recital.number,
                    id: docId
                });
                count++;
                if (count % 20 === 0) {
                    addLog(`Uploaded ${count}/${gdprRecitals.length} recitals...`);
                }
            }

            setStatus('success');
            addLog(`ALL ${gdprRecitals.length} GDPR RECITALS UPLOADED SUCCESSFULLY!`);
        } catch (error) {
            console.error(error);
            setStatus('error');
            addLog(`ERROR: ${error.message}`);
        }
    };

    return (
        <div className="p-8 max-w-2xl mx-auto bg-slate-900 text-slate-100 rounded-lg shadow-xl my-10">
            <h1 className="text-2xl font-bold mb-4">Upload GDPR Recitals</h1>
            <p className="mb-6 text-slate-400">
                Uploads all 173 GDPR recitals (scraped from gdpr-info.eu) to Firestore, replacing placeholders.
            </p>

            <button
                onClick={runMigration}
                disabled={status === 'migrating'}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded font-semibold disabled:opacity-50"
            >
                {status === 'migrating' ? 'Uploading...' : 'Upload GDPR Recitals'}
            </button>

            <div className="mt-6 bg-black p-4 rounded h-64 overflow-y-auto font-mono text-sm border border-slate-700">
                {logs.length === 0 ? <span className="text-slate-600">Waiting for start...</span> : logs.map((log, i) => (
                    <div key={i}>{log}</div>
                ))}
            </div>

            {status === 'success' && (
                <div className="mt-4 p-4 bg-green-900/30 border border-green-500 rounded text-green-200">
                    All GDPR recitals uploaded! The GDPR now has complete recital content.
                </div>
            )}
        </div>
    );
};

export default AddGDPRRecitals;
