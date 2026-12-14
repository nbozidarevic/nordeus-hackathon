using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class CloudCreep : Creep
    {
        public CloudCreep(Texture2D texture, Texture2D overlay, Vector2 absolutePosition, Path path)
            : base(texture, overlay, absolutePosition, path, 70, 70)
        {
            speed = 2;
            range = 550;
            fFireChangeDelay = 0.5f;

            aaSprite.IsAnimating = true;
            aaSprite.iFrameCount = 12;
            aaSprite.FrameLength = 0.15f;
        }

        public override void Fire()
        {
            Vector2 position = getCenter();
            Vector2 v1 = getCenter();
            Vector2 v2 = InGameScreen.player.getCenter();

            float projectile_speed = 5;
            if (InGameScreen.Rush) projectile_speed = 3;

            Vector2 direction = v2 - v1;

            if (direction.Length() < 0.1) return;

            Projectile p = new Projectile(position, direction, InGameScreen.CloudBulletTexture);
            p.isPlayer = false;
            p.projectileSpeed = projectile_speed;
            InGameScreen.projectiles.Add(p);
        }
    }
}
