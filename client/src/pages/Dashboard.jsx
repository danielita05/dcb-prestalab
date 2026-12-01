import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlarmClock, ArrowRight, CircleCheck, Clock, Inbox, Package, Users, Wrench } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { LOAN_STATUS, formatDate } from "../labels";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import Badge from "../components/Badge";
import CategoryIcon from "../components/CategoryIcon";
import EmptyState from "../components/EmptyState";
import { useToast } from "../components/Toast";

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loans, setLoans] = useState([]);

  useEffect(() => {
    Promise.all([api("/stats"), api("/loans")])
      .then(([s, l]) => {
        setStats(s);
        setLoans(l);
      })
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  if (!stats) return <Loader />;

  const cards = [
    { label: "Equipos disponibles", value: stats.available, icon: CircleCheck, tone: "mint" },
    { label: "Préstamos activos", value: stats.activeLoans, icon: Clock, tone: "sky" },
    { label: "Solicitudes pendientes", value: stats.pendingLoans, icon: Inbox, tone: "peach" },
    { label: "Préstamos vencidos", value: stats.overdueLoans, icon: AlarmClock, tone: "rose" },
  ];

  const bars = [
    { label: "Disponibles", value: stats.available, tone: "mint" },
    { label: "Prestados", value: stats.borrowed, tone: "sky" },
    { label: "Mantenimiento", value: stats.maintenance, tone: "lemon" },
  ];

  const recent = loans.slice(0, 5);

  return (
    <>
      <PageHeader title={"Hola, " + user.name.split(" ")[0] + " 👋"} subtitle="Así va el laboratorio hoy" />

      <div className="stats">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className={"stat tone-" + tone}>
            <div className="stat-icon"><Icon size={22} /></div>
            <div>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2>Solicitudes recientes</h2>
            <Link to="/solicitudes" className="link">Ver todas <ArrowRight size={16} /></Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState icon={Inbox} title="Sin solicitudes todavía" text="Cuando un alumno pida un equipo aparecerá aquí." />
          ) : (
            <ul className="list">
              {recent.map((l) => (
                <li key={l.id} className="list-item">
                  <CategoryIcon category={l.equipmentCategory} size={18} />
                  <div className="list-text">
                    <strong>{l.equipmentName}</strong>
                    <span className="muted">{l.userName} · {formatDate(l.startDate)}</span>
                  </div>
                  <Badge tone={l.overdue ? "rose" : LOAN_STATUS[l.status].tone}>{l.overdue ? "Vencido" : LOAN_STATUS[l.status].label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Inventario</h2>
            <span className="muted"><Package size={16} /> {stats.totalEquipment} equipos</span>
          </div>
          <div className="bars">
            {bars.map((b) => (
              <div key={b.label} className="bar-row">
                <span>{b.label}</span>
                <div className="bar-track">
                  <div className={"bar-fill tone-" + b.tone} style={{ width: stats.totalEquipment ? (b.value / stats.totalEquipment) * 100 + "%" : 0 }} />
                </div>
                <strong>{b.value}</strong>
              </div>
            ))}
          </div>
          <div className="mini-stats">
            <div><Users size={18} /> {stats.totalUsers} usuarios</div>
            <div><Wrench size={18} /> {stats.maintenance} en mantenimiento</div>
          </div>
        </section>
      </div>
    </>
  );
}
