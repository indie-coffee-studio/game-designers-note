import React from 'react';
import { Breadcrumb, H1, H2, LI, P, UL } from '@/components/ui.jsx';

export default function Page({ go }) {
  return (
    <div>
      <Breadcrumb auto go={go} />
      <H1>Multiplayer</H1>
      <H2 id="teamwork-pvps">Teamwork PvPs</H2>
      <UL>
        <LI>Unlike co-op games, overemphasizing teamwork in PvPs can create friction — players may be unwilling to communicate or simply want their moment of individual heroism.</LI>
        <LI>Offline is different. In face-to-face settings, communication and teamwork is natural. E.g. Killer Queen — a 5v5 arcade game.</LI>
      </UL>
      <H2 id="role-design-as-game-space">Role Design as Game-theoretic Space</H2>
      <P>A strong role should create opportunities for interaction and counterplay. Evaluate it by asking:</P>
      <UL>
        <LI>How many distinct countermeasures are available?</LI>
        <LI>Are the countermeasures varied, or do they all collapse into the same response?</LI>
        <LI>How difficult are the conditions for using each countermeasure?</LI>
        <LI>Is the countermeasure effective enough to change the situation when it succeeds?</LI>
      </UL>
    </div>
  );
}
