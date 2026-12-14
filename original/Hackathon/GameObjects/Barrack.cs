using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;
using Hackathon.Screens;

namespace Hackathon.GameObjects
{
    class Barrack : Building
    {
        float fSpawnDelayTimer;
        float fSpawnDelay = 15.0f;

        List<Path> paths;

        public Barrack(Texture2D texture, Texture2D overlay, int Width, int Height, Vector2 position, List<Path> paths, int health = 500)
            : base(texture, overlay, Width, Height, position, 1)
        {  
            this.paths = paths;

            this.Width = Width;
            this.Height = Height;

            if (texture != InGameScreen.barrackGlavniTexture)
            {
                aaSprite.iFrameCount = 16;
                aaSprite.FrameLength = 0.1f;
            }

            this.health = maxHealth = health;

            fSpawnDelayTimer = 15.0f;

            GenerateOverlayColors();
        }

        #region XNA Methods

        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);

            fSpawnDelayTimer += (float)gameTime.ElapsedGameTime.TotalSeconds;
            if (fSpawnDelayTimer > fSpawnDelay)
            {
                SpawnCreeps(7, new Vector2(X + Width / 2, Y + Height / 2), 100);
                fSpawnDelayTimer = 0.0f;
            }
        }

        #endregion

        public void SpawnCreeps(int count, Vector2 origin, int radius)
        {
            int iterations = 0;
            int currPath = 0;

            if (InGameScreen.creeps.Count >= InGameScreen.MaxNumberOfCreeps) return;

            Random r = new Random();
            for (int i = 0; i < count && iterations < 300; i++)
            {
                iterations++;

                double dist = r.NextDouble() * radius;
                double angle = r.NextDouble() * Math.PI * 2.0;
                float x, y;
                x = (float)(Math.Cos(angle) * dist);
                y = (float)(Math.Sin(angle) * dist);

                Vector2 position = new Vector2(origin.X - x, origin.Y - y);

                Creep creep;
                if (i % 3 == 0)
                {
                    creep = new FourWayCreep(InGameScreen.creepTexture, InGameScreen.creepOverlayTexture, position, paths[currPath]);
                }
                else if (i % 3 == 1)
                {
                    creep = new CloudCreep(InGameScreen.cloudTexture, InGameScreen.cloudOverlayTexture, position, paths[currPath]);
                }
                else
                {
                    creep = new BladeCreep(InGameScreen.bladeTexture, InGameScreen.bladeOverlayTexture, position, paths[currPath]);
                }

                currPath = (currPath + 1) % paths.Count;

                bool b = true;

                foreach (Creep c in InGameScreen.creeps)
                {
                    if (c.BoundingBox.Intersects(creep.BoundingBox))
                    {
                        b = false;
                        break;
                    }
                }

                if (creep.fCollisionWithMap())
                {
                    break;
                }

                if (b)
                {
                    InGameScreen.creeps.Add(creep);
                }
                else
                {
                    i--;
                }
            }
        }
    }
}
