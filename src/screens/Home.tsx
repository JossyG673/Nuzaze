import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Modal, Progress, Toggle } from '../components/ui';
import { useApp, WIDGET_LABELS, type WidgetId } from '../state/appStore';
import { useRecords } from '../hooks/useRecords';
import { useSchedule } from '../hooks/useSchedule';
import {
  formatEthiopian,
  formatGregorian,
  gregorianToEthiopian,
  WEEKDAYS_AM,
} from '../lib/ethiopianCalendar';
import { CALENDAR_REVIEW_NOTE, currentSeason, liturgicalEventsOn, upcomingEvents } from '../lib/calendarData';
import { reflectionForDate } from '../data/library';
import { relativeAmharic, todayISO, weekdayShortForISO, greetingForHour } from '../lib/datetime';
import { PRAYERS, READING_PLANS } from '../data/library';
import type { ExamSession } from '../engine/session';
import type { Activity, Goal, Reminder } from '../types/planner';

export function HomeScreen() {
  const navigate = useNavigate();
  const settings = useApp((state) => state.settings);
  const updateSettings = useApp((state) => state.updateSettings);
  const showToast = useApp((state) => state.showToast);
  const [managerOpen, setManagerOpen] = useState(false);

  const sessions = useRecords<ExamSession & { id: string }>('sessions');
  const activities = useRecords<Activity>('activities');
  const goals = useRecords<Goal>('goals');
  const reminders = useRecords<Reminder>('reminders');
  const journal = useRecords<{ id: string; date: string; text: string; updatedAt: string }>('journal');
  const { completeActivity } = useSchedule();

  const now = new Date();
  const today = todayISO(now);
  const eth = gregorianToEthiopian({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  const greg = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  const reflection = reflectionForDate(now);
  const season = currentSeason(eth);
  const todayEvents = useMemo(() => liturgicalEventsOn(eth), [eth.year, eth.month, eth.day]);
  const upcoming = useMemo(() => upcomingEvents(eth, 3), [eth.year, eth.month, eth.day]);

  const todaysActivities = activities.items.filter((activity) => activity.date === today);
  const doneCount = todaysActivities.filter((activity) => activity.done).length;
  const activeGoals = goals.items.filter((goal) => goal.active !== false).slice(0, 3);
  const recentSessions = sessions.items.slice(0, 3);
  const nextReminders = reminders.items.filter((reminder) => reminder.enabled !== false).slice(0, 3);
  const journalToday = journal.items.find((entry) => entry.date === today);
  const plan = READING_PLANS[0];
  const enabledWidgets = settings.widgets.filter((widget) => widget.enabled).map((widget) => widget.id);

  const has = (id: WidgetId) => enabledWidgets.includes(id);

  function toggleWidget(id: WidgetId, enabled: boolean) {
    void updateSettings({
      widgets: settings.widgets.map((widget) => (widget.id === id ? { ...widget, enabled } : widget)),
    });
  }

  function moveWidget(id: WidgetId, direction: -1 | 1) {
    const widgets = [...settings.widgets];
    const index = widgets.findIndex((widget) => widget.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= widgets.length) return;
    [widgets[index], widgets[target]] = [widgets[target], widgets[index]];
    void updateSettings({ widgets });
  }

  async function toggleActivity(activity: Activity) {
    const updated = await completeActivity(activity);
    showToast(updated.done ? 'ተግባሩ ተጠናቅቋል' : 'ተግባሩ ወደ ላይ ተመልሷል');
  }

  return (
    <div className="page">
      {has('greeting') ? (
        <div className="card hero">
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div className="grow">
              <p className="muted" style={{ fontSize: '0.76rem', letterSpacing: '0.04em' }}>
                {WEEKDAYS_AM[(eth.day + 0) % 7] && weekdayShortForISO(today)} · {greetingForHour(now.getHours())}
              </p>
              <h1 style={{ marginTop: 2 }}>
                {settings.displayName ? `${settings.displayName}` : 'ውድ ወንድም/እህት'}
              </h1>
              <p className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
                ልብህን መርምር። ስህተትህን በቅንነት ተገንዘብ። ንስሐ ለመግባት ተዘጋጅ።
              </p>
            </div>
            <button
              className="header-action"
              style={{ background: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.25)', color: '#fdf6e9' }}
              onClick={() => setManagerOpen(true)}
              aria-label="የዳሽቦርድ ካርዶችን አስተካክል"
            >
              <Icon name="filter" size={18} />
            </button>
          </div>

          {has('dates') ? (
            <>
              <div className="gold-rule" />
              <div className="hero-date">
                <span className="big">{formatEthiopian(eth, { numerals: settings.amharicNumerals })}</span>
              </div>
              {settings.showGregorian ? (
                <p className="muted" style={{ marginTop: 2, fontSize: '0.76rem' }}>
                  {formatGregorian(greg, { amharic: true })} · {weekdayShortForISO(today)}
                </p>
              ) : null}
            </>
          ) : null}

          {has('church') ? (
            <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
              <span className="tag gold">
                <Icon name="flame" size={12} /> {season}
              </span>
              {todayEvents.slice(0, 1).map((event) => (
                <span key={event.id} className="tag" style={{ background: 'rgba(255,255,255,0.14)', color: '#fdf6e9', borderColor: 'transparent' }}>
                  {event.name}
                </span>
              ))}
              {upcoming[0] ? (
                <span className="tag" style={{ background: 'rgba(255,255,255,0.14)', color: '#fdf6e9', borderColor: 'transparent' }}>
                  {upcoming[0].item.name} · {upcoming[0].daysAway === 0 ? 'ዛሬ' : `${upcoming[0].daysAway} ቀን`}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {has('reflection') ? (
        <div className="card accent" onClick={() => navigate('/journal')} style={{ cursor: 'pointer' }}>
          <div className="row-between">
            <div className="card-title"><Icon name="sparkle" size={18} className="icon" /> የዕለቱ አንጸባራቂ</div>
            <span className="tiny">የ{eth.year} ዓ.ም</span>
          </div>
          <div className="gold-rule" />
          <h3 style={{ marginBottom: 4 }}>{reflection.title}</h3>
          <p className="muted" style={{ fontSize: '0.86rem' }}>{reflection.body}</p>
          <p style={{ marginTop: 10, fontSize: '0.86rem', fontWeight: 600 }}>«{reflection.prompt}»</p>
          <div className="row" style={{ marginTop: 10, gap: 8 }}>
            <span className="tag brand">{journalToday ? 'ዛሬ ጽፈሃል' : 'ጆርናል ጻፍ'}</span>
            <Icon name="chevronRight" size={16} className="chev" />
          </div>
        </div>
      ) : null}

      {has('quick') ? (
        <div className="grid-2">
          <button className="card" style={{ textAlign: 'left' }} onClick={() => navigate('/exam')}>
            <Icon name="searchHeart" size={22} className="icon" style={{ color: 'var(--gold)' }} />
            <h3 style={{ marginTop: 8 }}>ሕሊናዬን መመርመር</h3>
            <p className="tiny">6 የምርመራ ዓይነቶች</p>
          </button>
          <button className="card" style={{ textAlign: 'left' }} onClick={() => navigate('/library?tab=prayers')}>
            <Icon name="book" size={22} style={{ color: 'var(--gold)' }} />
            <h3 style={{ marginTop: 8 }}>ጸሎትና ትምህርት</h3>
            <p className="tiny">{PRAYERS.length} የጸሎት ማዕቀፎች</p>
          </button>
          <button className="card" style={{ textAlign: 'left' }} onClick={() => navigate('/library?tab=bible')}>
            <Icon name="bookmark" size={22} style={{ color: 'var(--gold)' }} />
            <h3 style={{ marginTop: 8 }}>የመጽሐፍ ቅዱስ ንባብ</h3>
            <p className="tiny">{plan.title}</p>
          </button>
          <button className="card" style={{ textAlign: 'left' }} onClick={() => navigate('/records')}>
            <Icon name="records" size={22} style={{ color: 'var(--gold)' }} />
            <h3 style={{ marginTop: 8 }}>መዝገቦቼ</h3>
            <p className="tiny">{sessions.items.length} ምርመራዎች</p>
          </button>
        </div>
      ) : null}

      {has('prayer') ? (
        <div className="card">
          <div className="row-between">
            <div className="card-title"><Icon name="clock" size={18} className="icon" /> የዕለቱ የጸሎት እቅድ</div>
            <button className="btn quiet" onClick={() => navigate('/plan')}>አስተዳድር</button>
          </div>
          <div className="gold-rule" />
          {todaysActivities.length === 0 ? (
            <p className="muted" style={{ fontSize: '0.84rem' }}>
              ለዛሬ የተዘጋጀ ተግባር የለም። በ«የሕይወት እቅድ» ውስጥ ጸሎት፣ ንባብና ሌሎች ተግባራትን መጨመር ትችላለህ።
            </p>
          ) : (
            <>
              <div className="row-between" style={{ marginBottom: 6 }}>
                <span className="tiny">{doneCount} / {todaysActivities.length} ተጠናቅቋል</span>
              </div>
              <Progress value={todaysActivities.length ? (doneCount / todaysActivities.length) * 100 : 0} />
              <div className="list" style={{ marginTop: 8 }}>
                {todaysActivities.slice(0, 4).map((activity) => (
                  <button key={activity.id} className="list-item" onClick={() => void toggleActivity(activity)}>
                    <Icon name={activity.done ? 'checkCircle' : 'play'} size={19} className="icon" />
                    <span className="grow" style={{ textDecoration: activity.done ? 'line-through' : 'none' }}>
                      <span style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600 }}>{activity.title}</span>
                      <span className="tiny">{activity.time ?? 'ሰዓት አልተወሰነም'}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      ) : null}

      {has('goals') ? (
        <div className="card">
          <div className="row-between">
            <div className="card-title"><Icon name="target" size={18} className="icon" /> የመንፈሳዊ ግቦች</div>
            <button className="btn quiet" onClick={() => navigate('/plan')}>ሁሉንም</button>
          </div>
          <div className="gold-rule" />
          {activeGoals.length === 0 ? (
            <p className="muted" style={{ fontSize: '0.84rem' }}>ግብ አልተቀመጠም። አንድ ትንሽ ግብ መጀመር ይቻላል።</p>
          ) : (
            <div className="stack">
              {activeGoals.map((goal) => (
                <div key={goal.id}>
                  <div className="row-between" style={{ marginBottom: 4 }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{goal.title}</span>
                    <span className="tiny">{goal.progress}/{goal.target}</span>
                  </div>
                  <Progress value={goal.target ? Math.min(100, (goal.progress / goal.target) * 100) : 0} />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {has('bible') ? (
        <button className="card" style={{ textAlign: 'left' }} onClick={() => navigate('/library?tab=plans')}>
          <div className="card-title"><Icon name="bookmark" size={18} className="icon" /> የመጽሐፍ ቅዱስ ንባብ እቅድ</div>
          <div className="gold-rule" />
          <h3>{plan.title}</h3>
          <p className="muted" style={{ fontSize: '0.82rem' }}>{plan.description}</p>
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            <span className="tag">{plan.days} ቀን</span>
            <span className="tag">{plan.dailyMinutes} ደቂቃ / ቀን</span>
          </div>
        </button>
      ) : null}

      {has('reminders') ? (
        <div className="card">
          <div className="row-between">
            <div className="card-title"><Icon name="bell" size={18} className="icon" /> ማስታወሻዎች</div>
            <button className="btn quiet" onClick={() => navigate('/plan?tab=reminders')}>አስተዳድር</button>
          </div>
          <div className="gold-rule" />
          {nextReminders.length === 0 ? (
            <p className="muted" style={{ fontSize: '0.84rem' }}>ማስታወሻ አልተዘጋጀም።</p>
          ) : (
            <div className="list">
              {nextReminders.map((reminder) => (
                <div key={reminder.id} className="list-item">
                  <Icon name="bell" size={18} className="icon" />
                  <span className="grow">
                    <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600 }}>{reminder.title}</span>
                    <span className="tiny">{reminder.time} · {reminder.frequency === 'daily' ? 'በየቀኑ' : 'በየሳምንቱ'}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {has('recent') ? (
        <div className="card">
          <div className="row-between">
            <div className="card-title"><Icon name="records" size={18} className="icon" /> የቅርብ ጊዜ ምርመራዎች</div>
            <button className="btn quiet" onClick={() => navigate('/records')}>ሁሉንም</button>
          </div>
          <div className="gold-rule" />
          {recentSessions.length === 0 ? (
            <p className="muted" style={{ fontSize: '0.84rem' }}>እስካሁን ምርመራ አልተጀመረም።</p>
          ) : (
            <div className="list">
              {recentSessions.map((session) => (
                <button
                  key={session.id}
                  className="list-item"
                  onClick={() => navigate(session.status === 'completed' ? `/exam/result/${session.id}` : `/exam/session/${session.id}`)}
                >
                  <Icon name={session.status === 'completed' ? 'checkCircle' : 'play'} size={18} className="icon" />
                  <span className="grow">
                    <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600 }}>{session.title}</span>
                    <span className="tiny">{relativeAmharic(session.updatedAt ?? session.createdAt ?? new Date().toISOString())}</span>
                  </span>
                  <span className={`tag ${session.status === 'completed' ? 'forest' : 'gold'}`}>
                    {session.status === 'completed' ? 'ተጠናቅቋል' : 'በሂደት'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {has('growth') ? (
        <div className="card">
          <div className="card-title"><Icon name="chart" size={18} className="icon" /> የመንፈሳዊ እድገት ማጠቃለያ</div>
          <div className="gold-rule" />
          <div className="grid-3">
            <div className="stat">
              <span className="value">{sessions.items.filter((s) => s.status === 'completed').length}</span>
              <span className="label">የተጠናቀቁ ምርመራዎች</span>
            </div>
            <div className="stat">
              <span className="value">{journal.items.length}</span>
              <span className="label">የጆርናል ማስታወሻ</span>
            </div>
            <div className="stat">
              <span className="value">{goals.items.filter((g) => g.progress >= g.target).length}</span>
              <span className="label">የተጠናቀቁ ግቦች</span>
            </div>
          </div>
          <p className="tiny" style={{ marginTop: 8 }}>
            እነዚህ ቁጥሮች ለማስታወስ ብቻ ናቸው፤ የመንፈሳዊ ደረጃ መለኪያ አይደሉም።
          </p>
        </div>
      ) : null}

      <div className="card accent">
        <div className="row-between">
          <div className="card-title"><Icon name="sparkle" size={18} className="icon" /> ኑዛዜ AI</div>
          <span className="tag gold">አማራጭ</span>
        </div>
        <p className="tiny" style={{ marginTop: 6 }}>
          በተመረጠ ትምህርት መዝገብ ላይ የተመሠረተ አጋዥ። ካህን አይደለም፤ ይቅርታ ወይም ፍርድ አይሰጥም። ሁሉም አገልግሎቶች የራሳቸው ፈቃድ አላቸው።
        </p>
        <div className="chips" style={{ marginTop: 8 }}>
          <button className="chip" onClick={() => navigate('/ai')}>AI ማዕከል</button>
          <button className="chip" onClick={() => navigate('/assistant')}>ውይይት</button>
          <button className="chip" onClick={() => navigate('/ai/report')}>የኑዛዜ ረቂቅ</button>
          <button className="chip" onClick={() => navigate('/ai/routine')}>የሕይወት እቅድ</button>
        </div>
      </div>

      <div className="card flat" style={{ background: 'transparent' }}>
        <p className="tiny">
          {CALENDAR_REVIEW_NOTE} · የትምህርት ይዘት የካህን ማረጋገጫ በመጠባበቅ ላይ ነው።
        </p>
      </div>

      <Modal open={managerOpen} title="የዳሽቦርድ ካርዶች" subtitle="የምትፈልገውን አብራ/አጥፋ፤ ቅደም ተከተሉንም ቀይር።" onClose={() => setManagerOpen(false)}>
        <div className="widget-drag">
          {settings.widgets.map((widget) => (
            <div key={widget.id} className="stack" style={{ gap: 4 }}>
              <Toggle
                checked={widget.enabled}
                onChange={(next) => toggleWidget(widget.id, next)}
                label={WIDGET_LABELS[widget.id]}
              />
              <div className="row" style={{ gap: 6, paddingBottom: 6 }}>
                <button className="btn small ghost" onClick={() => moveWidget(widget.id, -1)} aria-label="ወደ ላይ">
                  <Icon name="chevronDown" size={14} style={{ transform: 'rotate(180deg)' }} />
                </button>
                <button className="btn small ghost" onClick={() => moveWidget(widget.id, 1)} aria-label="ወደ ታች">
                  <Icon name="chevronDown" size={14} />
                </button>
                <span className="tiny">ቦታ ቀይር</span>
              </div>
            </div>
          ))}
        </div>
        <div className="modal-actions">
          <button className="btn primary block" onClick={() => setManagerOpen(false)}>ተጠናቅቋል</button>
        </div>
      </Modal>
    </div>
  );
}
