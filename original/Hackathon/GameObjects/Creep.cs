using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Hackathon.Utility;
using Microsoft.Xna.Framework.Graphics;
using Hackathon.Screens;
using Microsoft.Xna.Framework;

namespace Hackathon.GameObjects
{
    class Creep : Unit
    {
        Path path;

        public int range;

        int CurrentPointIndex = 0;
        ControlPoint CurrentPoint;
        bool finishedPath;        
        bool finishedPoint;

        public Creep(Texture2D texture, Texture2D overlay, Vector2 absolutePosition, Path _path, int width, int height)
        {
            path = new Path();

            int plen = _path.list.Count;

            for (int i = 0; i < plen; i++ )
            {
                path.Add(_path.Get(i));
            }

            for (int i = plen - 1; i >= 0; i--)
            {
                path.Add(_path.Get(i));
            }

            overlayTexture = overlay;

            CurrentPointIndex = 0;
            if (path.list.Count > 0)
            {
                CurrentPoint = path.Get(0);
                finishedPath = false;
            }
            else
            {
                finishedPath = true;
            }
            finishedPoint = false;

            // Size

            Width = width;
            Height = height;
            
            // Create sprite

            aaSprite = new AnimatedSprite(texture, 0, 0, Width, Height, 1);
            aaSprite.IsAnimating = false;

            // Set position

            this.absolutePosition = absolutePosition;

            GenerateOverlayColors();
        }

        #region XNA Methods

        public override void Update(GameTime gameTime)
        {
            base.Update(gameTime);

            // Shoot at player if you should

            fFireDelayTimer += (float)gameTime.ElapsedGameTime.TotalSeconds;

            if (fFireDelayTimer > fFireChangeDelay)
            {
                if ((InGameScreen.player.absolutePosition - this.absolutePosition).Length() < range)
                {
                    Fire();
                }

                fFireDelayTimer = 0.0f;
            }

            bool translated = false;
            Vector2 oldPosition = absolutePosition;

            if (fCollisionWithPlayer())
            {
                translated = true;
            }

            if (InGameScreen.Rush)
            {
                TranslateToPoint(InGameScreen.player.getCenter());
                return;
            }

            if ((getCenter() - InGameScreen.player.getCenter()).Length() < 500)
            {
                if (slobodnaPutanja(getCenter(), InGameScreen.player.getCenter()))
                {
                    if (!translated) TranslateToPoint(InGameScreen.player.getCenter());
                    translated = true;
                }
            }

            /*Random rand = new Random();
            if (rand.NextDouble() < 0.05)
            {
                if (!translated) TranslateToPoint(getCenter() + InGameScreen.randomVector(-50, 50));
                translated = true;
            }*/

            if (!translated)
            {
                if (!finishedPath)
                {
                    if (CurrentPoint.Close(getCenter()))
                    {
                        CurrentPointIndex++;
                        if (CurrentPointIndex >= path.list.Count)
                        {
                            CurrentPointIndex = 0;
                        }
                        CurrentPoint = path.Get(CurrentPointIndex);
                    }

                    TranslateToPoint(CurrentPoint.Center);
                }
            }

            /*if (!translated)
            {
                if (!finishedPath)
                {
                    if (CurrentPoint.Close(getCenter()))
                    {
                        CurrentPointIndex++;
                        if (CurrentPointIndex >= path.list.Count)
                        {
                            finishedPath = true;
                            int pind = CurrentPoint.index;
                            Random rand = new Random();
                            CurrentPoint = InGameScreen.ControlPoints[InGameScreen.ControlPointsGraphList[pind][rand.Next(0, InGameScreen.ControlPointsGraphList[pind].Count - 1)]];
                            CurrentPoint.Center = CurrentPoint.Center + InGameScreen.randomVector(-50, 50);
                        }
                        else
                        {
                            CurrentPoint = path.Get(CurrentPointIndex);
                            CurrentPoint.Center = CurrentPoint.Center + InGameScreen.randomVector(-50, 50);
                        }
                    }

                    if (!finishedPath)
                    {
                        TranslateToPoint(CurrentPoint.Center);
                        translated = true;
                    }
                }
                else
                {

                    //if (CurrentPoint.Close(getCenter()))
                    //{
                    //    int pind = CurrentPoint.index;
                    //    Random rand = new Random();
                    //    CurrentPoint = InGameScreen.ControlPoints[InGameScreen.ControlPointsGraphList[pind][rand.Next(0, InGameScreen.ControlPointsGraphList[pind].Count - 1)]];
                    //    CurrentPoint.Center = CurrentPoint.Center + InGameScreen.randomVector(-50, 50);
                    //}

                    //TranslateToPoint(CurrentPoint.Center);
                    //translated = true;

                    if (CurrentPoint.Close(getCenter()))
                    {
                        CurrentPoint.Center = InGameScreen.player.getCenter();
                        CurrentPoint.Radius = 200;
                    }

                    TranslateToPoint(CurrentPoint.Center);
                    translated = true;

                }
            }*/


            if (fCollisionWithMap())
            {
                absolutePosition = oldPosition;
                CurrentPointIndex--;
                if (CurrentPointIndex < 0) CurrentPointIndex = path.list.Count - 1;
                CurrentPoint = path.Get(CurrentPointIndex);
                //CurrentPoint.Center = getCenter() + InGameScreen.randomVector(-50, 50);
                //CurrentPoint = new ControlPoint(getCenter() + InGameScreen.randomVector(-50, 50), 25, CurrentPoint.index);
                //TranslateToPoint(getCenter() + InGameScreen.randomVector(-50, 50));
            }

        }

        public override void Draw(SpriteBatch spriteBatch)
        {
            Vector2 drawVector = getDrawVector();
            aaSprite.Draw(spriteBatch, (int)drawVector.X, (int)drawVector.Y, false);

            int top = (((int)drawVector.Y - 10) > 0) ? (int)drawVector.Y - 10 : (int)drawVector.Y + Height + 3;

            if (shouldDrawHealth)
            {
                spriteBatch.Draw(InGameScreen.healthBlack, new Rectangle((int)drawVector.X, top, Width, 7), Color.Chocolate);
                if (health / maxHealth > 0.2)
                    spriteBatch.Draw(InGameScreen.healthGreen, new Rectangle((int)drawVector.X + 1, top+1, (int)((Width - 2) * (health / maxHealth)), 5), Color.Chocolate);
                else
                    spriteBatch.Draw(InGameScreen.healthRed, new Rectangle((int)drawVector.X + 1, top+1, (int)((Width - 2) * (health / maxHealth)), 5), Color.Chocolate);
            }
        }

        public bool fCollisionWithPlayer()
        {
            return (getCenter() - InGameScreen.player.getCenter()).Length() < 50;
        }

        public bool slobodnaPutanja(Vector2 poc, Vector2 kr)
        {

            Vector2 pom = kr - poc;
            pom.Normalize();

            Color[] color = new Color[5];

            Vector2 tr = new Vector2(poc.X, poc.Y);

            while ((kr - tr).Length() > 5)
            {
                InGameScreen.map.mapOverlay.GetData<Color>(0, new Rectangle((int)tr.X, (int)tr.Y, 1, 1), color, 0, 1);
                if (color[0] == Color.White) return false;
                tr = tr + pom;
            }

            return true;
        }

        #endregion
    }
}
