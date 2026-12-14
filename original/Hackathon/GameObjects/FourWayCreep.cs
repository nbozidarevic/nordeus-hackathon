using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class FourWayCreep : Creep
    {
        public FourWayCreep(Texture2D texture, Texture2D overlay, Vector2 absolutePosition, Path path)
            : base(texture, overlay, absolutePosition, path, 50, 50)
        {
            speed = 2;
            range = 300;
            fFireChangeDelay = 1f;

            aaSprite.IsAnimating = true;
            aaSprite.iFrameCount = 8;
            aaSprite.FrameLength = 0.15f;
        }

        public override void Fire()
        {
            Vector2 position = new Vector2(absolutePosition.X + Width/2, absolutePosition.Y + Height/2);
            Vector2 v = getDrawVector();
            Vector2 direction = new Vector2(1, 0);

            float projectile_speed = 5;
            if (InGameScreen.Rush) projectile_speed = 2;

            Projectile p = new Projectile(position, direction, InGameScreen.TriangleBulletTexture);
            p.isPlayer = false;
            p.projectileSpeed = projectile_speed;
            InGameScreen.projectiles.Add(p);

            direction = new Vector2(-1, 0);
            p = new Projectile(position, direction, InGameScreen.TriangleBulletTexture);
            p.isPlayer = false;
            p.projectileSpeed = projectile_speed;
            InGameScreen.projectiles.Add(p);

            direction = new Vector2(0, 1);
            p = new Projectile(position, direction, InGameScreen.TriangleBulletTexture);
            p.isPlayer = false;
            p.projectileSpeed = projectile_speed;
            InGameScreen.projectiles.Add(p);

            direction = new Vector2(0, -1);
            p = new Projectile(position, direction, InGameScreen.TriangleBulletTexture);
            p.isPlayer = false;
            p.projectileSpeed = projectile_speed;
            InGameScreen.projectiles.Add(p);   
        }
    }
}
