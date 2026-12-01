import React, { useState } from 'react';
import styles from './EventsList.module.css';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import EventDetailModal from './EventDetailModal';
import { checkVacationOverlap } from '../../utils/vacationUtils';
import { parseLocalDate } from '../../utils/dateUtils';
import { getEventPriceGradient } from '../../utils/pricingUtils';

export const EventsList = ({ onEdit, onRefresh, events = [], vacations = [], viewMode = 'cards' }) => {
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [openTooltipId, setOpenTooltipId] = useState(null);

  const selectedEvent = selectedEventId !== null
    ? (events.find(e => e.id === selectedEventId) || null)
    : null;

  const handleEditClick = (event) => {
    setSelectedEventId(null);
    if (onEdit) onEdit(event);
  };

  if (events.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p>No hay eventos programados</p>
        <span className={styles.hint}>Añade uno nuevo arriba</span>
      </div>
    );
  }

  const groups = events.reduce((acc, ev) => {
    const d = parseLocalDate(ev.fecha);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(ev);
    return acc;
  }, {});

  const groupKeys = Object.keys(groups).sort();

  return (
    <div className={styles.container}>

      {groupKeys.map(key => {
        const [year, month] = key.split('-');
        const items = groups[key];
        const monthDate = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
        const headerLabel = format(monthDate, 'LLLL yyyy', { locale: es });
        const totalGross = items
          .filter(it => it.estado !== 'NEGOCIACION')
          .reduce((s, it) => s + (Number(it.presupuesto) || 0), 0);

        return (
          <section key={key} className={styles.monthSection}>
            <header className={styles.monthHeader}>
              <h2 className={styles.monthTitle}>{headerLabel}</h2>
              <span className={styles.monthSummary}>{totalGross.toLocaleString()} € en total</span>
            </header>
            
            {viewMode === 'cards' ? (
              <div className={styles.grid}>
                {items.map(ev => {
                  const eventDate = parseLocalDate(ev.fecha);
                  const isNegotiation = ev.estado === 'NEGOCIACION';
                  const isArchived = ev.archivado;
                  const overlaps = checkVacationOverlap(ev.fecha, vacations);
                  const priceGrad = getEventPriceGradient(ev.presupuesto, ev.equipo);

                  return (
                    <div 
                      key={ev.id} 
                      className={`${styles.eventCard} ${isNegotiation ? styles.negotiationCard : ''} ${isArchived ? styles.archivedCard : ''}`} 
                      onClick={() => setSelectedEventId(ev.id)}
                    >
                      {overlaps.length > 0 && (
                        <div className={styles.warningContainerCard} onClick={(e) => { e.stopPropagation(); setOpenTooltipId(openTooltipId === ev.id ? null : ev.id); }}>
                          <span className={styles.warningIcon}>⚠️</span>
                          {openTooltipId === ev.id && (
                            <div className={styles.warningDropdown}>
                              A este concierto no podrá venir a tocar {overlaps.join(', ')} (Día pedido)
                            </div>
                          )}
                        </div>
                      )}

                      <div className={styles.dateBlock}>
                        <span className={styles.dayNum}>{format(eventDate, 'd')}</span>
                        <span className={styles.dayName}>{format(eventDate, 'eee', { locale: es })}</span>
                      </div>

                      <div className={styles.cardInfo}>
                        <div className={styles.cardHeader}>
                          <div className={styles.headerBadges}>
                            <span className={`${styles.typeBadge} ${isNegotiation ? styles.negotiationBadge : ''}`}>
                              {isArchived ? '📁 Archivado' : (isNegotiation ? '⌛ Negociación' : ev.tipo)}
                            </span>
                            <span
                              className={`${styles.soundBadge} ${ev.equipo ? styles.soundBadgeOurs : styles.soundBadgeClient}`}
                              title={ev.equipo ? 'Equipo de sonido: Lo llevamos nosotros' : 'Equipo de sonido: Lo pone el cliente'}
                            >
                              🔊 {ev.equipo ? 'Nosotros' : 'Cliente'}
                            </span>
                          </div>
                          <span className={styles.time}>{ev.hora_comienzo || '--:--'}</span>
                        </div>
                        
                        <h3 className={styles.direccion}>{ev.direccion}</h3>
                        
                        <div className={styles.cardFooter}>
                          <span className={styles.contact}>👤 {ev.pContacto}</span>
                          <span 
                            className={styles.price}
                            style={{
                              background: priceGrad.background,
                              color: priceGrad.color,
                              border: `1px solid ${priceGrad.border}`,
                              boxShadow: priceGrad.glow,
                            }}
                            title={`Rentabilidad: ${priceGrad.badgeText} (Media con sonido ${priceGrad.soundOrigin}: ${priceGrad.target} €)`}
                          >
                            {Number(ev.presupuesto).toLocaleString()} €
                          </span>
                        </div>
                      </div>
                      
                      <div className={styles.cardHover}>
                        <span>Ver Detalles</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Día</th>
                      <th>Hora</th>
                      <th>Estado / Tipo</th>
                      <th>Sonido</th>
                      <th>Dirección / Lugar</th>
                      <th>Contacto</th>
                      <th className={styles.textRight}>Ppto.</th>
                      <th className={styles.textRight}>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(ev => {
                      const eventDate = parseLocalDate(ev.fecha);
                      const pending = Number(ev.presupuesto) - Number(ev.senal);
                      const isNegotiation = ev.estado === 'NEGOCIACION';
                      const overlaps = checkVacationOverlap(ev.fecha, vacations);
                      const priceGrad = getEventPriceGradient(ev.presupuesto, ev.equipo);

                      return (
                        <tr key={ev.id} onClick={() => setSelectedEventId(ev.id)} className={`${styles.tableRow} ${isNegotiation ? styles.negotiationRow : ''}`}>
                          <td className={styles.tableDate}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div>
                                <strong>{format(eventDate, 'dd')}</strong>
                                <small>{format(eventDate, 'eee', { locale: es })}</small>
                              </div>
                              {overlaps.length > 0 && (
                                <div className={styles.warningContainerTable} onClick={(e) => { e.stopPropagation(); setOpenTooltipId(openTooltipId === ev.id ? null : ev.id); }}>
                                  <span className={styles.warningIconSmall}>⚠️</span>
                                  {openTooltipId === ev.id && (
                                    <div className={styles.warningDropdown}>
                                      A este concierto no podrá venir a tocar {overlaps.join(', ')} (Día pedido)
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className={styles.tableTime}>{ev.hora_comienzo || '--:--'}</td>
                          <td>
                            <span className={`${styles.tableBadge} ${isNegotiation ? styles.negotiationBadgeSmall : ''}`}>
                              {isNegotiation ? 'Negociación' : ev.tipo}
                            </span>
                          </td>
                          <td>
                            <span className={`${styles.soundBadge} ${ev.equipo ? styles.soundBadgeOurs : styles.soundBadgeClient}`}>
                              🔊 {ev.equipo ? 'Nosotros' : 'Cliente'}
                            </span>
                          </td>
                          <td className={styles.tableAddress}>{ev.direccion}</td>
                          <td className={styles.tableContact}>
                            <div>{ev.pContacto}</div>
                            <small>{ev.tlf}</small>
                          </td>
                          <td className={styles.textRight}>
                            <span 
                              className={styles.tablePriceBadge}
                              style={{
                                background: priceGrad.background,
                                color: priceGrad.color,
                                border: `1px solid ${priceGrad.border}`,
                                boxShadow: priceGrad.glow,
                              }}
                              title={`Rentabilidad: ${priceGrad.badgeText} (Media con sonido ${priceGrad.soundOrigin}: ${priceGrad.target} €)`}
                            >
                              {Number(ev.presupuesto).toLocaleString()} €
                            </span>
                          </td>
                          <td className={styles.textRight}>
                            {pending > 0 ? (
                              <span className={styles.pendingBadge}>-{pending} €</span>
                            ) : (
                              <span className={styles.paidBadge}>Pagado</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}

      {selectedEvent && (
        <EventDetailModal 
          event={selectedEvent} 
          onClose={() => setSelectedEventId(null)} 
          onUpdate={onRefresh}
          onEdit={handleEditClick}
        />
      )}
    </div>
  );
};

export default EventsList;
