import { languages } from '@rider-trip/contracts';
import { formatDate, formatMoney, formatTime, languageNames, type Language } from '../i18n/index.ts';
import { appName, colors } from '../tokens/index.ts';
import { Button, Card, Checkbox, ChoiceGroup, Field, Logo, Notice, Tag } from '../web/index.tsx';
import { messages } from './messages.ts';

type Surface = 'web' | 'office';

const nothing = () => {};

function Showcase({ language, theme, surface }: { language: Language; theme: 'light' | 'dark'; surface: Surface }) {
  const t = messages(language);
  return (
    <section data-theme={theme} className="xem">
      <p><b>{t[theme]}</b></p>
      {surface === 'web' && <Logo />}
      <h2>{t.buttons}</h2>
      <div className="hang">
        <Button>{t.main}</Button>
        <Button look="outline">{t.outline}</Button>
        <Button disabled>{t.disabled}</Button>
        <Button look="danger">{t.urgent}</Button>
      </div>
      <div className="hang anh"><Logo onPhoto />{surface === 'web' && <Button look="light">{t.onPhoto}</Button>}</div>
      <div className="hang">
        <Button look="small">{t.small}</Button>
        <Button look="small" aria-pressed>{t.chosen}</Button>
        <Button look="small" disabled>{t.smallDisabled}</Button>
        <Button look="plain">{t.plain}</Button>
      </div>
      <ChoiceGroup legend={t.choice} value={2} onChange={nothing} options={[1, 2, 3, 4, 5].map((value) => ({ value, label: String(value) }))} />
      <p><b>{t.riders({ count: 1, days: 3 })}</b></p>

      <h2>{t.cards}</h2>
      <Card>
        <h3>{t.cardName}</h3>
        <p><b>{formatMoney(1_800_000)}</b></p>
        <small>{t.startsAt} {formatDate('2027-01-14', language)}</small>
        <Button full>{t.main}</Button>
      </Card>
      <Card selected>
        <h3>{t.selectedCard}</h3>
        <p><b>{formatMoney(600_000)}</b> <small>{t.perDay}</small></p>
        <div><Button look="small" aria-pressed>{t.chosen}</Button></div>
      </Card>

      <h2>{t.tags}</h2>
      <div><Tag>{t.instant}</Tag><Tag tone="warning">{t.waiting}</Tag><Tag tone="danger">{t.urgent}</Tag></div>
      <p><b>{t.replyBy({ time: formatTime('2027-01-14T16:35:00+07:00') })}</b></p>
      <Notice>{t.notice}</Notice>
      <Notice tone="success">{t.saved}</Notice>
      <Notice tone="danger">{t.overdue}</Notice>

      <h2>{t.fields}</h2>
      <Field label={t.startDate} type="date" defaultValue="2027-01-14" />
      <Field as="select" label={t.pickUp}><option>{t.station}</option></Field>
      <Field label={t.relative} hint={t.relativeHint} placeholder={t.relative} error={t.relativeError} />
      <Field as="textarea" label={t.review} rows={3} />
      <Checkbox defaultChecked>{t.agree}</Checkbox>

      <h2>{t.type}</h2>
      <h1>{t.h1}</h1>
      <h2>{t.h2}</h2>
      <h3>{t.h3}</h3>
      <p>{t.body}</p>
      <small>{t.smallText}</small>

      <h2>{t.colors}</h2>
      <ul className="mau">
        {Object.entries(colors[theme]).map(([name, value]) => <li key={name}><i style={{ background: value }} /><span>{name}<br /><small>{value}</small></span></li>)}
      </ul>
    </section>
  );
}

/** Web văn phòng chỉ có tiếng Việt (BA 12.1). */
export function Preview({ surface }: { surface: Surface }) {
  return (surface === 'web' ? languages : ['vi'] as const).map((language) => {
    const t = messages(language);
    return (
      <main key={language} id={language} lang={language}>
        <header>
          <h1>{appName}</h1>
          <nav className="hang">
            {surface === 'web' && languages.filter((other) => other !== language).map((other) => <a key={other} href={`#${other}`} className="rt-button-small">{languageNames[other]}</a>)}
            <a href={surface === 'web' ? 'xem-thu-van-phong.html' : 'xem-thu.html'} className="rt-button-small">{surface === 'web' ? t.officeWeb : t.guestWeb}</a>
          </nav>
          <p>{t.intro}</p>
        </header>
        <div className="doi"><Showcase language={language} theme="light" surface={surface} /><Showcase language={language} theme="dark" surface={surface} /></div>
      </main>
    );
  });
}
