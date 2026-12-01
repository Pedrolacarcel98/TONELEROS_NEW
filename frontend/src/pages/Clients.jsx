import React, { useState, useEffect } from 'react';
import { Header } from '../components/common/Header';
import ClientForm from '../components/clients/ClientForm';
import clientsService from '../services/clientsService';
import styles from './Clients.module.css';

export const Clients = () => {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchClients();
  }, [refreshKey]);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const data = await clientsService.getClients();
      setClients(data);
    } catch (error) {
      console.error('Error fetching clients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreated = () => {
    setShowForm(false);
    setEditingClient(null);
    setRefreshKey(prev => prev + 1);
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este cliente?')) {
      try {
        await clientsService.deleteClient(id);
        setRefreshKey(prev => prev + 1);
      } catch (error) {
        console.error('Error deleting client:', error);
      }
    }
  };

  const handleAddEvent = (client) => {
    // Redirigir a eventos con el ID del cliente en el estado o URL
    // Para simplificar, usaremos sessionStorage para pasar el contacto del cliente
    sessionStorage.setItem('prefill_event', JSON.stringify({
      pContacto: client.nombre,
      tlf: client.telefono,
      direccion: client.direccion,
      client_id: client.id
    }));
    window.location.hash = '#/events';
  };

  const filteredClients = clients.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.nombre || '').toLowerCase().includes(q) ||
      (c.telefono || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.direccion || '').toLowerCase().includes(q) ||
      (c.notas || '').toLowerCase().includes(q)
    );
  });

  const clientsWithPhone = clients.filter((c) => c.telefono && String(c.telefono).trim().length >= 6).length;

  return (
    <div className={styles.page}>
      <Header showBack={true} title="Clientes" />
      <main className="container">
        
        {/* Overview Cards */}
        {!loading && (
          <div className={styles.overviewCards}>
            <div className={styles.overviewCard}>
              <span className={styles.overviewValue}>{clients.length}</span>
              <span className={styles.overviewLabel}>Total Clientes</span>
            </div>
            <div className={styles.overviewCard}>
              <span className={styles.overviewValue}>{clientsWithPhone}</span>
              <span className={styles.overviewLabel}>Con Teléfono</span>
            </div>
          </div>
        )}

        <header className={styles.header}>
          <h1 className={styles.title}>Listado</h1>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Buscar cliente, teléfono o lugar..."
            className={styles.searchInput}
            aria-label="Buscar clientes"
          />
        </header>

        {/* Botón flotante en móvil, botón normal en desktop */}
        <button 
          className={`${styles.addBtn} ${styles.fabButton}`}
          onClick={() => {
            setEditingClient(null);
            setShowForm(!showForm);
            if (!showForm) {
              setTimeout(() => {
                document.getElementById('clientFormSection')?.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }
          }}
          title="Nuevo Cliente"
        >
          {showForm ? '✕ Cerrar' : '➕ Nuevo'}
        </button>

        {showForm && (
          <section id="clientFormSection" className={styles.formSection}>
            <ClientForm 
              onCreated={handleCreated} 
              initialData={editingClient}
              onCancel={() => setShowForm(false)}
            />
          </section>
        )}

        <section className={styles.listSection}>
          {loading ? (
            <div className={styles.loading}>Cargando clientes...</div>
          ) : filteredClients.length === 0 ? (
            <div className={styles.empty}>
              {search ? 'No hay clientes que coincidan con la búsqueda.' : 'No hay clientes registrados todavía.'}
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nombre / Empresa</th>
                    <th>Contacto</th>
                    <th>Dirección</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClients.map((client) => {
                    const digits = (client.telefono || '').replace(/\D/g, '');
                    const hasPhone = digits.length >= 6;
                    const waNum = digits.length === 9 ? `34${digits}` : digits;

                    return (
                      <tr key={client.id} className={styles.mobileCard}>
                        <td className={styles.clientName}>
                          <strong>{client.nombre}</strong>
                          {client.notas && <small>{client.notas}</small>}
                        </td>
                        <td className={styles.clientContact}>
                          {hasPhone ? (
                            <div className={styles.phoneLinks}>
                              <a href={`tel:${digits}`} className={styles.phonePill}>
                                📞 {client.telefono}
                              </a>
                              <a
                                href={`https://wa.me/${waNum}`}
                                target="_blank"
                                rel="noreferrer"
                                className={styles.waPill}
                                title="Abrir WhatsApp"
                              >
                                💬 WhatsApp
                              </a>
                            </div>
                          ) : (
                            <div>{client.telefono || '-'}</div>
                          )}
                          {client.email && <small>{client.email}</small>}
                        </td>
                        <td className={styles.clientAddress}>{client.direccion || '-'}</td>
                        <td className={styles.actions}>
                          <button 
                            onClick={() => handleAddEvent(client)}
                            className={styles.eventBtn}
                            title="Crear Evento"
                          >
                            📅 Evento
                          </button>
                          <button 
                            onClick={() => handleEdit(client)}
                            className={styles.editBtn}
                            title="Editar"
                          >
                            ✏️
                          </button>
                          <button 
                            onClick={() => handleDelete(client.id)}
                            className={styles.deleteBtn}
                            title="Eliminar"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Clients;
