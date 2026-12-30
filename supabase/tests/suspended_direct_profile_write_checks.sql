-- Runtime RLS checks for direct profile and private-profile writes by suspended accounts.
BEGIN;
INSERT INTO auth.users(id,email) VALUES
 ('ffffffff-ffff-4fff-8fff-fffffffffff1','suspended-direct-test@invalid.test'),
 ('ffffffff-ffff-4fff-8fff-fffffffffff2','suspended-direct-new@invalid.test');
INSERT INTO public.profiles(id,prenom,username,profile_private)
VALUES ('ffffffff-ffff-4fff-8fff-fffffffffff1','Before','before',false);
INSERT INTO public.prives(id,prefs)
VALUES ('ffffffff-ffff-4fff-8fff-fffffffffff1','{}'::jsonb);
INSERT INTO public.suspensions(user_id) VALUES
 ('ffffffff-ffff-4fff-8fff-fffffffffff1'),
 ('ffffffff-ffff-4fff-8fff-fffffffffff2');

SELECT set_config('request.jwt.claim.sub','ffffffff-ffff-4fff-8fff-fffffffffff1',false);
SET LOCAL ROLE authenticated;
DO $$
DECLARE v_count integer; v_blocked boolean;
BEGIN
 UPDATE public.profiles SET prenom='After'
 WHERE id='ffffffff-ffff-4fff-8fff-fffffffffff1';
 GET DIAGNOSTICS v_count=ROW_COUNT;
 IF v_count<>0 THEN RAISE EXCEPTION 'suspended user updated profiles directly'; END IF;

 UPDATE public.prives SET prefs='{"x":1}'::jsonb
 WHERE id='ffffffff-ffff-4fff-8fff-fffffffffff1';
 GET DIAGNOSTICS v_count=ROW_COUNT;
 IF v_count<>0 THEN RAISE EXCEPTION 'suspended user updated private profile directly'; END IF;

 v_blocked:=false;
 BEGIN
  INSERT INTO public.profiles(id,prenom,username,profile_private)
  VALUES ('ffffffff-ffff-4fff-8fff-fffffffffff2','New','new-suspended',false);
 EXCEPTION WHEN insufficient_privilege THEN v_blocked:=true;
 END;
 IF NOT v_blocked THEN RAISE EXCEPTION 'suspended user inserted a profile directly'; END IF;

 v_blocked:=false;
 BEGIN
  INSERT INTO public.prives(id,prefs)
  VALUES ('ffffffff-ffff-4fff-8fff-fffffffffff2','{}'::jsonb);
 EXCEPTION WHEN insufficient_privilege THEN v_blocked:=true;
 END;
 IF NOT v_blocked THEN RAISE EXCEPTION 'suspended user inserted private profile directly'; END IF;
END
$$;
RESET ROLE;
ROLLBACK;
