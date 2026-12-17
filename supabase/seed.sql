-- Generated from src/lib/sample.ts. Day and time values are offsets from today, so the demo never goes stale.
insert into public.items (id,type,title,owner,priority,due_offset,hours_blocked,waiting_on,customer_impact,sources,summary,why,next_step) values
('inc-77','Incident','Checkout payments failing for 4% of customers','Diego Alvarez','P1',0,0,'',true,array['Slack','GitHub'],'Payment API errors rose from 0.3% to 4.2% after the 07:50 deploy. Diego is preparing a rollback.','Customers cannot complete purchases while this stays open.','Confirm the rollback time with Diego and name someone to update support.'),
('chk-482','Blocker','Refund flow waiting on security review','Ben Carter','P1',1,48,'Security team review',false,array['GitHub','Jira'],'Pull request #482 is complete and tests pass, but it has had no security reviewer for two days.','The refund release is due tomorrow and cannot merge without this review.','Ask the security lead to assign a reviewer today.'),
('esc-19','Request','Northwind Retail reports duplicate charges','Grace Okafor','P1',0,0,'',true,array['Email'],'The customer reports 12 orders charged twice and asks for an explanation by end of day.','A named customer is waiting and has set a deadline.','Reply with an acknowledgement now and share findings by 5pm.'),
('dec-31','Decision','Cut saved cards or move the January release','Priya Nair','P1',0,0,'',false,array['Email','Jira'],'Product needs a call: drop saved cards from the January release, or move the date by one week.','Sprint planning tomorrow depends on your answer.','Reply to product with your choice and the reason.'),
('pay-88','Blocker','Sandbox credentials missing for new payment provider','Elena Rossi','P2',2,72,'Vendor support',false,array['Email'],'Elena asked the vendor for sandbox keys on Monday and followed up once. No reply yet.','Integration work has been idle for three days.','Escalate through the vendor account manager.'),
('db-12','Blocker','Order table migration needs DBA approval','Chen Wei','P2',1,20,'Database admin approval',false,array['Jira','Slack'],'The migration script is ready. It needs approval before the Friday maintenance window.','Missing the window pushes the change out a week.','Ping the DBA on call and share the rollback plan.'),
('pr-491','Review','Retry logic pull request waiting for review','Hiro Tanaka','P2',0,0,'',false,array['GitHub'],'Pull request #491 has 210 changed lines and one approval of two.','It is part of the payments reliability goal for this sprint.','Ask a second reviewer to pick it up before lunch.'),
('ux-54','Review','Receipt page design needs sign-off','Aisha Khan','P3',2,0,'',false,array['Slack'],'Design shared two receipt layouts and asked which one to build.','Front-end work starts Monday.','Pick a layout in the design thread.'),
('rel-214','Update','Version 2.14 deployed to production','Farid Haddad','P3',null,0,'',false,array['GitHub'],'The release pipeline finished. This deploy came just before the payment errors began.','Useful context for the open payment incident.','No action needed.'),
('chk-231','Update','Guest checkout finished and closed','Aisha Khan','P3',null,0,'',false,array['Jira'],'CHK-231 passed testing and moved to Done.','Sprint goal item complete.','Consider a thank-you note.'),
('pr-488','Update','Flaky order tests fixed and merged','Hiro Tanaka','P3',null,0,'',false,array['GitHub'],'Pull request #488 removes the timing issue behind random build failures.','Builds should fail less often.','No action needed.'),
('hr-6','Update','Grace shared the on-call rota for the holidays','Grace Okafor','P3',null,0,'',false,array['Slack'],'Holiday on-call cover is posted. All days have a name.','No coverage gaps to fix.','No action needed.')
on conflict (id) do nothing;

insert into public.messages (item_id,id,position,source,author,day_offset,time_of_day,body,url) values
('inc-77','m1',0,'Slack','Monitoring bot',0,'07:58','#incidents: error rate on /payments above 2%','https://slack.example.com/archives/CHECKOUT/inc-77-1'),
('inc-77','m2',1,'Slack','Diego Alvarez',0,'08:12','Looks tied to the retry change. Preparing rollback.','https://slack.example.com/archives/CHECKOUT/inc-77-2'),
('inc-77','m3',2,'GitHub','Diego Alvarez',0,'08:20','Opened revert pull request #495','https://github.example.com/checkout/pull/495'),
('chk-482','m1',0,'GitHub','Ben Carter',-2,'10:05','Requested review from the security team on #482','https://github.example.com/checkout/pull/482'),
('chk-482','m2',1,'Jira','Ben Carter',-1,'16:40','CHK-482 moved to Blocked','https://jira.example.com/browse/CHK-482'),
('chk-482','m3',2,'Slack','Ben Carter',-1,'16:42','Still no reviewer on the refund PR','https://slack.example.com/archives/CHECKOUT/chk-482-3'),
('esc-19','m1',0,'Email','Northwind Retail',0,'07:35','We see 12 duplicate charges since yesterday. Please explain by end of day.','https://mail.example.com/thread/esc-19-1'),
('esc-19','m2',1,'Email','Grace Okafor',0,'08:05','Looking into it.','https://mail.example.com/thread/esc-19-2'),
('dec-31','m1',0,'Email','Product lead',-1,'17:10','We need a decision before planning on Friday.','https://mail.example.com/thread/dec-31-1'),
('dec-31','m2',1,'Jira','Aisha Khan',-1,'18:00','Saved cards estimate raised from 5 to 13 points','https://jira.example.com/browse/DEC-31'),
('pay-88','m1',0,'Email','Elena Rossi',-3,'09:30','Requested sandbox access','https://mail.example.com/thread/pay-88-1'),
('pay-88','m2',1,'Email','Elena Rossi',-1,'09:15','Following up on the request','https://mail.example.com/thread/pay-88-2'),
('db-12','m1',0,'Jira','Chen Wei',-1,'14:00','DB-12 flagged as blocked','https://jira.example.com/browse/DB-12'),
('db-12','m2',1,'Slack','Chen Wei',-1,'14:05','Waiting on DBA sign-off','https://slack.example.com/archives/CHECKOUT/db-12-2'),
('pr-491','m1',0,'GitHub','Hiro Tanaka',-1,'11:20','Opened #491','https://github.example.com/checkout/pull/491'),
('pr-491','m2',1,'GitHub','Aisha Khan',-1,'15:45','Approved','https://github.example.com/checkout/pull/491'),
('ux-54','m1',0,'Slack','Design',-2,'13:00','Two options for the receipt page, feedback welcome','https://slack.example.com/archives/CHECKOUT/ux-54-1'),
('rel-214','m1',0,'GitHub','Release pipeline',0,'07:50','Deployed v2.14','https://github.example.com/checkout/pull/214'),
('chk-231','m1',0,'Jira','Aisha Khan',0,'08:30','CHK-231 moved to Done','https://jira.example.com/browse/CHK-231'),
('pr-488','m1',0,'GitHub','Hiro Tanaka',0,'08:48','Merged #488','https://github.example.com/checkout/pull/488'),
('hr-6','m1',0,'Slack','Grace Okafor',0,'09:02','Holiday rota is up','https://slack.example.com/archives/CHECKOUT/hr-6-1')
on conflict (item_id,id) do nothing;

